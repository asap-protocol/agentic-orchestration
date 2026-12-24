"use client"

import { toast } from "sonner"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Connection as ReactFlowConnection, Node, XYPosition } from "@xyflow/react"
import type { Connection, NodeType, Position, Workflow, WorkflowNode } from "@/lib/workflow-types"
import type { WorkflowNodeData } from "../canvas-node"
import { GRID_SIZE } from "../builder-constants"
import { NODE_TYPES } from "../node-types"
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
  /** Selects the new nodes or connections. */
  onAdded: (ids: string[]) => void
  onArranged: () => void
}) {
  const {
    workflowId,
    workflow,
    saveToHistory,
    mutateWorkflow,
    screenToFlowPosition,
    onAdded,
    onArranged,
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
        // A selected branch without a label asks for it.
        const isBranch = workflow.nodes.some(
          ({ id, type }) => id === connection.source && type === "condition",
        )
        if (isBranch) onAdded([((await response.json()) as Connection).id])
        saveToHistory(previous)
      }
      mutateWorkflow(workflowId)
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow, onAdded],
  )

  const handleBranchLabelChange = useCallback(
    async (connectionId: string, label: string) => {
      if (!workflowId || !workflow) return
      const previous = workflow
      const response = await safeFetch(
        "Could not change the label",
        `/api/workflows/${workflowId}/connections/${connectionId}`,
        jsonBody("PATCH", { label }),
      )
      if (response.ok) saveToHistory(previous)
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
      const typeLabel = NODE_TYPES[type].label
      const label = type === "agent" || type === "frame" ? `New ${typeLabel}` : typeLabel

      const nodePayload: Record<string, unknown> = {
        type,
        position: finalPosition,
        data: { label },
      }
      if (type === "frame") {
        nodePayload.data = { label, width: 400, height: 300 }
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
        onAdded([node.id])
        saveToHistory(previous)
      }
      mutateWorkflow(workflowId)
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow, screenToFlowPosition, onAdded],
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
      onArranged()
      mutateWorkflow(workflowId)
      toast.success("Nodes arranged")
      layoutTransitionTimeoutRef.current = setTimeout(() => {
        layoutTransitionTimeoutRef.current = null
        setIsLayoutTransitioning(false)
      }, 450)
    } else {
      setIsLayoutTransitioning(false)
    }
  }, [workflowId, workflow, saveToHistory, mutateWorkflow, onArranged])

  const handleDelete = useCallback(
    async (nodeIds: string[], connectionIds: string[] = []) => {
      if (!workflowId || !workflow || nodeIds.length + connectionIds.length === 0) return
      const previous = workflow
      const remove = (failure: string, path: string) =>
        safeFetch(failure, `/api/workflows/${workflowId}/${path}`, { method: "DELETE" })
      // The server deletes the connections of a node together with it.
      const otherConnections = workflow.connections.filter(
        ({ id, sourceId, targetId }) =>
          connectionIds.includes(id) && !nodeIds.includes(sourceId) && !nodeIds.includes(targetId),
      )
      const results = await Promise.all([
        ...nodeIds.map((id) => remove("Could not delete the node", `nodes/${id}`)),
        ...otherConnections.map(({ id }) =>
          remove("Could not delete the connection", `connections/${id}`),
        ),
      ])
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
    handleBranchLabelChange,
    handleNodeDragStop,
    handleAddNode,
    handleAddFrame,
    handleAutoLayout,
    handleDelete,
    handleSaveVersion,
  }
}
