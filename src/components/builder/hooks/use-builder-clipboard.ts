"use client"

import { toast } from "sonner"
import { useCallback, useRef } from "react"
import { jsonBody } from "@/lib/fetch-json"
import type { Connection, WorkflowNode } from "@/lib/workflow-types"
import { safeFetch } from "../safe-fetch"
import { inTurn, type ChangeWorkflow } from "../workflow-edits"

type ClipboardPayload = {
  nodes: WorkflowNode[]
  connections: Connection[]
}

const countOf = ({ length }: string[]) => (length === 1 ? "Node" : `${length} nodes`)

export function useBuilderClipboard(options: {
  workflowId: string
  editWorkflow: ChangeWorkflow
  onNodesAdded: (nodeIds: string[]) => void
}) {
  const { workflowId, editWorkflow, onNodesAdded } = options
  const clipboardRef = useRef<ClipboardPayload | null>(null)

  const copyNodeIds = useCallback(
    async (nodeIds: string[]) => {
      const response = await safeFetch(
        "Could not copy",
        `/api/workflows/${workflowId}/copy`,
        jsonBody("POST", { nodeIds }),
      )
      if (!response.ok) return false
      const result = await response.json()
      clipboardRef.current = { nodes: result.nodes ?? [], connections: result.connections ?? [] }
      return true
    },
    [workflowId],
  )

  /** Resolves to the number of new nodes. */
  const pasteNodes = useCallback(
    async (failure: string) => {
      const response = await safeFetch(
        failure,
        `/api/workflows/${workflowId}/paste`,
        jsonBody("POST", clipboardRef.current),
      )
      if (!response.ok) return 0
      const { nodeIds }: { nodeIds: string[] } = await response.json()
      onNodesAdded(nodeIds)
      return nodeIds.length
    },
    [workflowId, onNodesAdded],
  )

  const handleCopy = useCallback(
    async (nodeIds: string[]) => {
      if (!nodeIds.length) return
      const isCopied = await inTurn(() => copyNodeIds(nodeIds))
      if (isCopied) toast.success(`${countOf(nodeIds)} copied to clipboard`)
    },
    [copyNodeIds],
  )

  const handlePaste = useCallback(
    () =>
      editWorkflow(async () => {
        if (!clipboardRef.current?.nodes.length) {
          toast.error("Nothing to paste")
          return false
        }
        const count = await pasteNodes("Could not paste")
        if (count > 0) toast.success(`Pasted ${count} node(s)`)
        return count > 0
      }),
    [editWorkflow, pasteNodes],
  )

  const handleDuplicate = useCallback(
    async (nodeIds: string[]) => {
      if (!nodeIds.length) return
      await editWorkflow(async () => {
        const isDuplicated =
          (await copyNodeIds(nodeIds)) && (await pasteNodes("Could not duplicate")) > 0
        if (isDuplicated) toast.success(`${countOf(nodeIds)} duplicated`)
        return isDuplicated
      })
    },
    [editWorkflow, copyNodeIds, pasteNodes],
  )

  return { handleCopy, handlePaste, handleDuplicate }
}
