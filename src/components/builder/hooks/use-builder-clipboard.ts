"use client"

import { toast } from "sonner"
import { useCallback, useRef } from "react"
import type { Connection, Workflow, WorkflowNode } from "@/lib/workflow-types"
import { safeFetch } from "../safe-fetch"

type ClipboardPayload = {
  nodes: WorkflowNode[]
  connections: Connection[]
}

type SaveToHistory = (snapshot?: Workflow) => void

export function useBuilderClipboard(options: {
  workflowId: string | null
  selectedNodeIds: string[]
  workflow: Workflow | null | undefined
  saveToHistory: SaveToHistory
  mutateWorkflow: (id: string) => void
  onNodesAdded: (nodeIds: string[]) => void
}) {
  const { workflowId, selectedNodeIds, workflow, saveToHistory, mutateWorkflow, onNodesAdded } =
    options
  const clipboardRef = useRef<ClipboardPayload | null>(null)

  const copyNodeIds = useCallback(
    async (nodeIds: string[]) => {
      if (!nodeIds.length || !workflowId) return false
      const response = await safeFetch("Could not copy", `/api/workflows/${workflowId}/copy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nodeIds }),
      })
      if (!response.ok) return false
      const result = await response.json()
      clipboardRef.current = { nodes: result.nodes ?? [], connections: result.connections ?? [] }
      return true
    },
    [workflowId],
  )

  const handleCopy = useCallback(async () => {
    if (!selectedNodeIds.length) return
    const ok = await copyNodeIds(selectedNodeIds)
    if (ok) {
      toast.success(
        selectedNodeIds.length === 1
          ? "Node copied to clipboard"
          : `${selectedNodeIds.length} nodes copied to clipboard`,
      )
    }
  }, [selectedNodeIds, copyNodeIds])

  const handlePaste = useCallback(async () => {
    if (!workflowId || !workflow) return
    const clipboard = clipboardRef.current
    if (!clipboard?.nodes?.length) {
      toast.error("Nothing to paste")
      return
    }
    const previous = workflow
    const response = await safeFetch("Could not paste", `/api/workflows/${workflowId}/paste`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nodes: clipboard.nodes, connections: clipboard.connections }),
    })
    if (response.ok) {
      const { nodeIds }: { nodeIds: string[] } = await response.json()
      onNodesAdded(nodeIds)
      saveToHistory(previous)
      mutateWorkflow(workflowId)
      toast.success(`Pasted ${nodeIds.length} node(s)`)
    }
  }, [workflowId, workflow, saveToHistory, mutateWorkflow, onNodesAdded])

  const duplicateNodeIds = useCallback(
    async (nodeIds: string[], successTitle: string) => {
      if (!nodeIds.length || !workflowId || !workflow) return
      const previous = workflow
      const copied = await copyNodeIds(nodeIds)
      if (!copied || !clipboardRef.current) return
      const pasteRes = await safeFetch(
        "Could not duplicate",
        `/api/workflows/${workflowId}/paste`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nodes: clipboardRef.current.nodes,
            connections: clipboardRef.current.connections,
          }),
        },
      )
      if (pasteRes.ok) {
        onNodesAdded((await pasteRes.json()).nodeIds)
        saveToHistory(previous)
        mutateWorkflow(workflowId)
        toast.success(successTitle)
      }
    },
    [workflowId, workflow, copyNodeIds, saveToHistory, mutateWorkflow, onNodesAdded],
  )

  const handleDuplicate = useCallback(async () => {
    await duplicateNodeIds(
      selectedNodeIds,
      selectedNodeIds.length === 1
        ? "Node duplicated"
        : `${selectedNodeIds.length} nodes duplicated`,
    )
  }, [selectedNodeIds, duplicateNodeIds])

  const handleDuplicateById = useCallback(
    async (nodeId: string) => {
      await duplicateNodeIds([nodeId], "Node duplicated")
    },
    [duplicateNodeIds],
  )

  const handleCopyById = useCallback(
    async (nodeId: string) => {
      const ok = await copyNodeIds([nodeId])
      if (ok) {
        toast.success("Node copied to clipboard")
      }
    },
    [copyNodeIds],
  )

  return {
    handleCopy,
    handlePaste,
    handleDuplicate,
    handleDuplicateById,
    handleCopyById,
  }
}
