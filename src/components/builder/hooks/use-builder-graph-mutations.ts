"use client"

import { toast } from "sonner"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Connection as ReactFlowConnection, Node, XYPosition } from "@xyflow/react"
import type { NodeType, Position, Workflow, WorkflowNode } from "@/lib/workflow-types"
import type { WorkflowNodeData } from "../canvas-node"
import { GRID_SIZE } from "../builder-constants"
import { safeFetch } from "../safe-fetch"
import { jsonBody } from "@/lib/fetch-json"
import { mutate } from "swr"

type SaveToHistory = (snapshot?: Workflow) => void

export function useBuilderGraphMutations(options: {
  workflowId: string | null
  workflow: Workflow | null | undefined
  saveToHistory: SaveToHistory
  mutateWorkflow: (id: string) => void
  screenToFlowPosition: (position: XYPosition) => XYPosition
  onNodesAdded: (nodeIds: string[]) => void
}) {
  const {
    workflowId,
    workflow,
    saveToHistory,
    mutateWorkflow,
    screenToFlowPosition,
    onNodesAdded,
  } = options

  const layoutTransitionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isLayoutTransitioning, setIsLayoutTransitioning] = useState(false)

  useEffect(() => {
    return () => {
      if (layoutTransitionTimeoutRef.current) {
        clearTimeout(layoutTransitionTimeoutRef.current)
        layoutTransitionTimeoutRef.current = null
      }
    }
  }, [])

  const handleAssignToFrame = useCallback(
    async (nodeId: string, frameId: string) => {
      if (!workflowId || !workflow) return
      const previous = workflow
      const response = await safeFetch(
        "Could not add the node to the frame",
        `/api/workflows/${workflowId}/nodes/${nodeId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ parentId: frameId }),
        },
      )
      if (!response.ok) {
        mutateWorkflow(workflowId)
        return
      }
      saveToHistory(previous)
      mutateWorkflow(workflowId)
      toast.success("Node added to frame")
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow],
  )

  const handleRemoveFromFrame = useCallback(
    async (nodeId: string) => {
      if (!workflowId || !workflow) return
      const previous = workflow
      const response = await safeFetch(
        "Could not remove the node from the frame",
        `/api/workflows/${workflowId}/nodes/${nodeId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ parentId: null }),
        },
      )
      if (!response.ok) {
        mutateWorkflow(workflowId)
        return
      }
      saveToHistory(previous)
      mutateWorkflow(workflowId)
      toast.success("Node removed from frame")
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow],
  )

  const handleFrameLabelChange = useCallback(
    async (nodeId: string, newLabel: string) => {
      if (!workflowId || !workflow) return
      const node = workflow.nodes.find((n) => n.id === nodeId)
      if (!node) return
      const previous = workflow
      const response = await safeFetch(
        "Could not rename the frame",
        `/api/workflows/${workflowId}/nodes/${nodeId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: { ...node.data, label: newLabel } }),
        },
      )
      if (response.ok) {
        saveToHistory(previous)
      }
      mutateWorkflow(workflowId)
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow],
  )

  const handleConnect = useCallback(
    async (connection: ReactFlowConnection) => {
      if (!workflowId || !workflow || !connection.source || !connection.target) return
      const previous = workflow
      const response = await safeFetch(
        "Could not connect the nodes",
        `/api/workflows/${workflowId}/connections`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sourceId: connection.source,
            targetId: connection.target,
            sourceHandle: connection.sourceHandle ?? undefined,
            targetHandle: connection.targetHandle ?? undefined,
          }),
        },
      )
      if (response.ok) {
        saveToHistory(previous)
      }
      mutateWorkflow(workflowId)
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow],
  )

  const handleNodeDragStop = useCallback(
    async (_: React.MouseEvent, node: Node<WorkflowNodeData, NodeType>) => {
      if (!workflowId || !workflow) return
      const previous = workflow
      const snappedPosition = {
        x: Math.round(node.position.x / GRID_SIZE) * GRID_SIZE,
        y: Math.round(node.position.y / GRID_SIZE) * GRID_SIZE,
      }
      const response = await safeFetch(
        "Could not move the node",
        `/api/workflows/${workflowId}/nodes/${node.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ position: snappedPosition }),
        },
      )
      if (response.ok) {
        saveToHistory(previous)
      }
      mutateWorkflow(workflowId)
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow],
  )

  const handleAddNode = useCallback(
    async (type: NodeType, position?: Position) => {
      if (!workflowId || !workflow) return
      const previous = workflow

      let posX: number
      let posY: number

      if (position) {
        posX = Math.round(position.x / GRID_SIZE) * GRID_SIZE
        posY = Math.round(position.y / GRID_SIZE) * GRID_SIZE
      } else {
        const center = screenToFlowPosition({
          x: typeof window !== "undefined" ? window.innerWidth / 2 : 400,
          y: typeof window !== "undefined" ? window.innerHeight / 2 : 300,
        })
        posX = Math.round(center.x / GRID_SIZE) * GRID_SIZE
        posY = Math.round(center.y / GRID_SIZE) * GRID_SIZE
      }

      while (
        workflow.nodes.some(
          (n) => Math.abs(n.position.x - posX) < 10 && Math.abs(n.position.y - posY) < 10,
        )
      ) {
        posX += GRID_SIZE * 2
        posY += GRID_SIZE * 2
      }

      const finalPosition = { x: posX, y: posY }
      const labels: Record<NodeType, string> = {
        start: "Start",
        end: "End",
        agent: "New Agent",
        guardrail: "Guardrail",
        condition: "Condition",
        mcp: "MCP Server",
        "user-approval": "User Approval",
        "file-search": "File Search",
        frame: "New Frame",
      }

      const nodePayload: Record<string, unknown> = {
        type,
        position: finalPosition,
        data: { label: labels[type] },
      }
      if (type === "frame") {
        nodePayload.data = { label: labels[type], width: 400, height: 300 }
        nodePayload.style = { width: 400, height: 300 }
      }

      const response = await safeFetch(
        "Could not add the node",
        `/api/workflows/${workflowId}/nodes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(nodePayload),
        },
      )
      if (response.ok) {
        const node: WorkflowNode = await response.json()
        onNodesAdded([node.id])
        saveToHistory(previous)
      }
      mutateWorkflow(workflowId)
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow, screenToFlowPosition, onNodesAdded],
  )

  const handleAddFrame = useCallback(() => {
    handleAddNode("frame")
  }, [handleAddNode])

  const handleAutoLayout = useCallback(async () => {
    if (!workflowId || !workflow) return
    if (layoutTransitionTimeoutRef.current) {
      clearTimeout(layoutTransitionTimeoutRef.current)
      layoutTransitionTimeoutRef.current = null
    }
    const previous = workflow
    setIsLayoutTransitioning(true)
    const response = await safeFetch(
      "Could not arrange the nodes",
      `/api/workflows/${workflowId}/auto-layout`,
      { method: "POST" },
    )
    if (response.ok) {
      saveToHistory(previous)
      mutateWorkflow(workflowId)
      toast.success("Nodes arranged")
      layoutTransitionTimeoutRef.current = setTimeout(() => {
        layoutTransitionTimeoutRef.current = null
        setIsLayoutTransitioning(false)
      }, 450)
    } else {
      setIsLayoutTransitioning(false)
    }
  }, [workflowId, workflow, saveToHistory, mutateWorkflow])

  const handleDelete = useCallback(
    async (nodeIds: string[], connectionIds: string[] = []) => {
      if (!workflowId || !workflow || nodeIds.length + connectionIds.length === 0) return
      const previous = workflow
      const results = await Promise.all(
        nodeIds.map((nodeId) =>
          safeFetch("Could not delete the node", `/api/workflows/${workflowId}/nodes/${nodeId}`, {
            method: "DELETE",
          }),
        ),
      )
      if (connectionIds.length > 0) {
        const gone = (id: string) => nodeIds.includes(id)
        const connections = workflow.connections.filter(
          (c) => !connectionIds.includes(c.id) && !gone(c.sourceId) && !gone(c.targetId),
        )
        // Show it now: a second delete before the reload must not bring this connection back.
        mutate(`/api/workflows/${workflowId}`, { ...workflow, connections }, { revalidate: false })
        results.push(
          await safeFetch(
            "Could not delete the connection",
            `/api/workflows/${workflowId}`,
            jsonBody("PATCH", { connections }),
          ),
        )
      }
      if (results.some((response) => response.ok)) saveToHistory(previous)
      mutateWorkflow(workflowId)
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow],
  )

  /** Resolves to false when the server has no copy. */
  const handleSaveVersion = useCallback(
    async (description: string) => {
      const url = `/api/workflows/${workflowId}/versions`
      const init = jsonBody("POST", { description })
      const response = await safeFetch("Could not save the version", url, init)
      if (response.ok) {
        toast.success("Version saved")
        void mutate(url)
      }
      return response.ok
    },
    [workflowId],
  )

  return {
    isLayoutTransitioning,
    handleAssignToFrame,
    handleRemoveFromFrame,
    handleFrameLabelChange,
    handleConnect,
    handleNodeDragStop,
    handleAddNode,
    handleAddFrame,
    handleAutoLayout,
    handleDelete,
    handleSaveVersion,
  }
}
