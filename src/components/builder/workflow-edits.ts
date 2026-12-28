import { useCallback, useSyncExternalStore } from "react"
import { useSWRConfig } from "swr"
import type { Workflow } from "@/lib/workflow-types"
import { safeFetch } from "./safe-fetch"

type Preview = (workflow: Workflow) => Workflow

let lastTurn: Promise<unknown> = Promise.resolve()
let waitingCount = 0
const listeners = new Set<() => void>()

function changeWaitingCount(change: 1 | -1) {
  waitingCount += change
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** True while a task of `inTurn` waits or works. */
export const useIsSaving = () =>
  useSyncExternalStore(
    subscribe,
    () => waitingCount > 0,
    () => false,
  )

/** For a task of `inTurn` that works: true when another one waits for it. */
export const hasNextTurn = () => waitingCount > 1

/** Resolves when every task that is in the queue now is done. */
export const turnsSettled = () => lastTurn

/**
 * Runs a task after all the tasks before it. The routes read the workflow, change it and write it
 * back, so two at the same moment would lose one of the changes. A task that waits for another
 * one never ends.
 */
export function inTurn<T>(task: () => Promise<T>): Promise<T> {
  changeWaitingCount(1)
  const turn = lastTurn.then(task).finally(() => changeWaitingCount(-1))
  lastTurn = turn.catch(() => {})
  return turn
}

/**
 * The workflows with changes that wait. `saved` is what the server has, or null when the last read
 * failed. The canvas shows it with all the previews. It is not in the hook, because a change can
 * wait longer than the canvas is open.
 */
const waitingChanges = new Map<string, { saved: Workflow | null; previews: Preview[] }>()

/** The workflow of an answer. When its body does not arrive, only true: the server did the change. */
export const workflowOf = async (response: Response): Promise<Workflow | boolean> =>
  response.ok && response.json().catch(() => true)

/**
 * Gives a function that changes the workflow, one change at a time. `change` gets the workflow
 * that the server has at its turn. It resolves to false when the server changed nothing, and to
 * the workflow of the answer when there is one, which saves a read. `preview` shows the change on
 * the canvas until then.
 *
 * @example
 * await changeWorkflow(async ({ nodes }) => (await safeFetch(failure, url, init)).ok)
 */
export function useWorkflowEdits(workflowId: string) {
  const { cache, mutate } = useSWRConfig()

  return useCallback(
    (
      change: (saved: Workflow) => Promise<Workflow | boolean>,
      preview: Preview = (workflow) => workflow,
    ) => {
      const key = `/api/workflows/${workflowId}`
      // Without a change that waits, the cache is what the server has.
      const state = waitingChanges.get(key) ?? {
        saved: (cache.get(key)?.data as Workflow | undefined) ?? null,
        previews: [],
      }
      waitingChanges.set(key, state)

      const read = async (): Promise<Workflow | null> => {
        const response = await safeFetch("Could not read the workflow", key)
        return response.ok ? response.json().catch(() => null) : null
      }
      const show = (workflow: Workflow | null) =>
        workflow
          ? mutate(
              key,
              state.previews.reduce((shown, next) => next(shown), workflow),
              { revalidate: !state.saved },
            )
          : mutate(key)

      state.previews.push(preview)
      if (state.saved) void show(state.saved)
      return inTurn(async () => {
        let result: Workflow | boolean = false
        let before: Workflow | null = null
        try {
          before = state.saved ??= await read()
          if (before) result = await change(before)
          return result !== false
        } finally {
          state.saved = typeof result === "object" ? result : await read()
          state.previews.splice(state.previews.indexOf(preview), 1)
          if (state.saved && state.previews.length === 0) waitingChanges.delete(key)
          // When the change and the read both fail, the preview must not stay.
          void show(state.saved ?? (result === false ? before : null))
        }
      })
    },
    [workflowId, cache, mutate],
  )
}

export type ChangeWorkflow = ReturnType<typeof useWorkflowEdits>
