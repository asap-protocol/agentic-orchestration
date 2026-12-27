"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { NodeData } from "@/lib/workflow-types"
import { jsonBody } from "@/lib/fetch-json"
import { safeFetch } from "../safe-fetch"
import type { ChangeWorkflow } from "../workflow-edits"

const SAVE_DELAY_MS = 600

type Drafts = Record<string, NodeData>
export type DraftStatus = "idle" | "saving" | "saved" | "failed"

/**
 * Node properties that the user typed and the server does not have yet, by node id. They save
 * themselves after a short pause. A draft goes away only when its save works.
 */
export function useNodeDrafts(workflowId: string, editWorkflow: ChangeWorkflow) {
  const [drafts, setDrafts] = useState<Drafts>({})
  const [lastSave, setLastSave] = useState<"saved" | "failed" | null>(null)
  const draftsRef = useRef(drafts)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const savingRef = useRef(Promise.resolve(true))

  const replaceDrafts = useCallback((next: Drafts) => {
    draftsRef.current = next
    setDrafts(next)
  }, [])

  const saveDrafts = useCallback(async (): Promise<boolean> => {
    const pending = draftsRef.current
    if (Object.keys(pending).length === 0) return true

    setLastSave(null)
    let failedIds = Object.keys(pending)
    await editWorkflow(
      async ({ nodes }) => {
        // The draft of a node that an earlier change deleted goes away.
        const draftIds = nodes.map(({ id }) => id).filter((id) => pending[id])
        failedIds = []
        for (const id of draftIds) {
          const url = `/api/workflows/${workflowId}/nodes/${id}`
          const init = jsonBody("PATCH", { data: pending[id] })
          const { ok } = await safeFetch("Could not save the node", url, init)
          if (!ok) failedIds.push(id)
        }
        return failedIds.length < draftIds.length
      },
      (shown) => ({
        ...shown,
        nodes: shown.nodes.map((node) => ({ ...node, data: pending[node.id] ?? node.data })),
      }),
    )

    const isUnsaved = ([id, data]: [string, NodeData]) =>
      failedIds.includes(id) || data !== pending[id]
    replaceDrafts(Object.fromEntries(Object.entries(draftsRef.current).filter(isUnsaved)))
    setLastSave(failedIds.length > 0 ? "failed" : "saved")
    return failedIds.length === 0
  }, [workflowId, editWorkflow, replaceDrafts])

  /** Saves now. Resolves to false when a draft could not be saved. */
  const flushDrafts = useCallback(() => {
    clearTimeout(timerRef.current)
    savingRef.current = savingRef.current.then(saveDrafts)
    return savingRef.current
  }, [saveDrafts])

  const editNode = useCallback(
    (nodeId: string, data: NodeData) => {
      replaceDrafts({ ...draftsRef.current, [nodeId]: data })
      clearTimeout(timerRef.current)
      timerRef.current = setTimeout(flushDrafts, SAVE_DELAY_MS)
    },
    [flushDrafts, replaceDrafts],
  )

  useEffect(() => () => void flushDrafts(), [flushDrafts])

  const hasDrafts = Object.keys(drafts).length > 0
  useEffect(() => {
    if (!hasDrafts) return
    const askBeforeLeaving = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", askBeforeLeaving)
    return () => window.removeEventListener("beforeunload", askBeforeLeaving)
  }, [hasDrafts])

  const draftStatus: DraftStatus =
    lastSave === "failed" ? "failed" : hasDrafts ? "saving" : (lastSave ?? "idle")

  return { drafts, hasDrafts, draftStatus, editNode, flushDrafts }
}
