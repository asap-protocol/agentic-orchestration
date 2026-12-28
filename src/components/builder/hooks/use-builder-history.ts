"use client"

import { toast } from "sonner"
import { useCallback, useSyncExternalStore } from "react"
import { mutate } from "swr"
import { jsonBody } from "@/lib/fetch-json"
import { getHistoryManager } from "@/lib/history-manager"
import type { Workflow, WorkflowVersion } from "@/lib/workflow-types"
import { safeFetch } from "../safe-fetch"
import { hasNextTurn, inTurn, useWorkflowEdits, type ChangeWorkflow } from "../workflow-edits"

let undoToast: string | number | null = null

export function dismissUndoToast() {
  if (undoToast !== null) toast.dismiss(undoToast)
  undoToast = null
}

/**
 * A message with "Undo". That undoes the last change, so the next change takes the message away,
 * and there is no "Undo" when the next change waits already.
 */
export function showUndoToast(message: string, onUndo: () => void, description?: string) {
  dismissUndoToast()
  // Each one has an id of its own: sonner dismisses in the next frame, and would take a new
  // message with the same id too.
  undoToast = toast.success(message, {
    description,
    action: hasNextTurn() ? undefined : { label: "Undo", onClick: onUndo },
  })
}

function subscribeHistory(workflowId: string, onStoreChange: () => void): () => void {
  return getHistoryManager(workflowId).subscribe(onStoreChange)
}

/** Primitive snapshot so useSyncExternalStore can compare by value. */
function getHistoryFlagsSnapshot(workflowId: string): string {
  const manager = getHistoryManager(workflowId)
  return `${manager.getRevision()}|${manager.canUndo() ? 1 : 0}|${manager.canRedo() ? 1 : 0}`
}

const graphOf = ({ nodes, connections }: Workflow | WorkflowVersion) =>
  JSON.stringify([nodes, connections])

export function useBuilderHistory(workflowId: string) {
  const changeWorkflow = useWorkflowEdits(workflowId)

  const flagsSnapshot = useSyncExternalStore(
    (onStoreChange) => subscribeHistory(workflowId, onStoreChange),
    () => getHistoryFlagsSnapshot(workflowId),
    () => "0|0|0",
  )
  const [, canUndoBit, canRedoBit] = flagsSnapshot.split("|")

  const saveGraph = useCallback(
    async (failure: string, { nodes, connections }: Pick<Workflow, "nodes" | "connections">) => {
      const init = jsonBody("PATCH", { nodes, connections })
      const response = await safeFetch(failure, `/api/workflows/${workflowId}`, init)
      return response.ok && ((await response.json()) as Workflow)
    },
    [workflowId],
  )

  /** Changes the workflow, with an undo step when the graph is not the same after it. */
  const editWorkflow: ChangeWorkflow = useCallback(
    (change, preview) => {
      dismissUndoToast()
      return changeWorkflow(async (saved) => {
        const result = await change(saved)
        const isChanged = result === true || (result && graphOf(result) !== graphOf(saved))
        if (isChanged) getHistoryManager(workflowId).saveState(saved)
        return result
      }, preview)
    },
    [workflowId, changeWorkflow],
  )

  const goThroughHistory = useCallback(
    (direction: "undo" | "redo", opposite: "undo" | "redo") => {
      dismissUndoToast()
      return changeWorkflow(async (saved) => {
        const history = getHistoryManager(workflowId)
        const graph = history[direction](saved)
        if (!graph) return false
        const result = await saveGraph(`Could not ${direction}`, graph)
        if (!result) history[opposite](graph)
        return result
      })
    },
    [workflowId, changeWorkflow, saveGraph],
  )
  const handleUndo = useCallback(() => goThroughHistory("undo", "redo"), [goThroughHistory])
  const handleRedo = useCallback(() => goThroughHistory("redo", "undo"), [goThroughHistory])

  /** Resolves to false when the server has no copy. */
  const saveVersion = useCallback(
    async (description: string) => {
      const url = `/api/workflows/${workflowId}/versions`
      const init = jsonBody("POST", { description })
      const { ok } = await safeFetch("Could not save the version", url, init)
      if (ok) {
        toast.success("Version saved")
        void mutate(url)
      }
      return ok
    },
    [workflowId],
  )
  const handleSaveVersion = useCallback(
    () => inTurn(() => saveVersion("Manual save")),
    [saveVersion],
  )

  /** First saves a copy of what it replaces, when none of the versions has it. */
  const handleRestoreVersion = useCallback(
    (version: WorkflowVersion, versions: WorkflowVersion[]) =>
      editWorkflow(async (saved) => {
        const hasCopy =
          versions.some((v) => graphOf(v) === graphOf(saved)) ||
          (await saveVersion(`Before the restore of ${version.name}`))
        if (!hasCopy) return false
        const result = await saveGraph("Could not restore the version", version)
        if (result) {
          showUndoToast(
            `Restored ${version.name}`,
            handleUndo,
            "The version list has a copy of what it replaced.",
          )
        }
        return result
      }),
    [editWorkflow, saveGraph, saveVersion, handleUndo],
  )

  return {
    canUndo: canUndoBit === "1",
    canRedo: canRedoBit === "1",
    editWorkflow,
    handleUndo,
    handleRedo,
    handleSaveVersion,
    handleRestoreVersion,
  }
}
