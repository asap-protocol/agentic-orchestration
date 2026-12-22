"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { mutate } from "swr"
import type { NodeData, Workflow } from "@/lib/workflow-types"
import { jsonBody } from "@/lib/fetch-json"
import { safeFetch } from "../safe-fetch"

const SAVE_DELAY_MS = 600

type Drafts = Record<string, NodeData>
export type DraftStatus = "idle" | "saving" | "saved" | "failed"

/**
 * Node properties that the user typed and the server does not have yet, by node id. They save
 * themselves after a short pause. A draft goes away only when its save works.
 */
export function useNodeDrafts(options: {
  workflowId: string
  workflow: Workflow | undefined
  saveToHistory: (snapshot: Workflow) => void
}) {
  const [drafts, setDrafts] = useState<Drafts>({})
  const [lastSave, setLastSave] = useState<"saved" | "failed" | null>(null)
  const draftsRef = useRef(drafts)
  const optionsRef = useRef(options)
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const savingRef = useRef(Promise.resolve(true))
  useEffect(() => {
    optionsRef.current = options
  })

  const replaceDrafts = useCallback((next: Drafts) => {
    draftsRef.current = next
    setDrafts(next)
  }, [])

  const saveDrafts = useCallback(async (): Promise<boolean> => {
    const { workflowId, workflow, saveToHistory } = optionsRef.current
    const pending = draftsRef.current
    if (!workflow || Object.keys(pending).length === 0) return true

    setLastSave(null)
    const key = `/api/workflows/${workflowId}`
    // Other actions take their undo step from the cache, so the new text must be there first.
    const nodes = workflow.nodes.map((node) => ({ ...node, data: pending[node.id] ?? node.data }))
    void mutate(key, { ...workflow, nodes }, { revalidate: false })

    const failedIds: string[] = []
    const draftNodes = workflow.nodes.filter((node) => pending[node.id])
    for (const { id } of draftNodes) {
      const init = jsonBody("PATCH", { data: pending[id] })
      const res = await safeFetch("Could not save the node", `${key}/nodes/${id}`, init)
      if (!res.ok) failedIds.push(id)
    }
    if (failedIds.length < draftNodes.length) {
      saveToHistory(workflow)
      await mutate(key)
    }

    const isUnsaved = ([id, data]: [string, NodeData]) =>
      failedIds.includes(id) || data !== pending[id]
    replaceDrafts(Object.fromEntries(Object.entries(draftsRef.current).filter(isUnsaved)))
    setLastSave(failedIds.length > 0 ? "failed" : "saved")
    return failedIds.length === 0
  }, [replaceDrafts])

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
