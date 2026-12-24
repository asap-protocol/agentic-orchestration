"use client"

import { toast } from "sonner"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Connection as ReactFlowConnection, Node, XYPosition } from "@xyflow/react"
import type { Connection, NodeType, Position, Workflow, WorkflowNode } from "@/lib/workflow-types"
import type { WorkflowNodeData } from "../canvas-node"
import { GRID_SIZE } from "../builder-constants"
import { NODE_TYPES } from "../node-types"
import { safeFetch } from "../safe-fetch"
import { NODE_SIZE } from "@/lib/auto-layout"
import { jsonBody } from "@/lib/fetch-json"
import { mutate } from "swr"

const COLUMN_WIDTH = NODE_SIZE.width + GRID_SIZE * 4

type SaveToHistory = (snapshot?: Workflow) => void

/** Start, an agent and End, connected. */
const FIRST_WORKFLOW = {
  nodes: (["start", "agent", "end"] as const).map((type, i) => ({
    id: type,
    type,
    position: { x: i * COLUMN_WIDTH, y: 0 },
    data: { label: type === "agent" ? "New Agent" : NODE_TYPES[type].label },
  })),
  connections: [
    { sourceId: "start", targetId: "agent" },
    { sourceId: "agent", targetId: "end" },
  ],
}

/** The first free place to the right of a node, from its own height down. */
function placeAfter(nodeId: string, nodes: WorkflowNode[]): Position {
  const onCanvas = (node: WorkflowNode): Position => {
    const parent = nodes.find(({ id }) => id === node.parentId)
    return {
      x: node.position.x + (parent?.position.x ?? 0),
      y: node.position.y + (parent?.position.y ?? 0),
    }
  }
  const source = onCanvas(nodes.find(({ id }) => id === nodeId)!)
  const place = { x: source.x + COLUMN_WIDTH, y: source.y }
  const taken = nodes.filter(({ type }) => type !== "frame").map(onCanvas)
  while (
    taken.some(
      ({ x, y }) =>
        Math.abs(x - place.x) < NODE_SIZE.width && Math.abs(y - place.y) < NODE_SIZE.height,
    )
  ) {
    place.y += GRID_SIZE
  }
  return place
}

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

  /** Resolves to null when the server has no copy. */
  const createNode = useCallback(
    async (type: NodeType, position: Position): Promise<WorkflowNode | null> => {
      const typeLabel = NODE_TYPES[type].label
      const label = type === "agent" || type === "frame" ? `New ${typeLabel}` : typeLabel
      const size = type === "frame" && { width: 400, height: 300 }
      const response = await safeFetch(
        "Could not add the node",
        `/api/workflows/${workflowId}/nodes`,
        jsonBody("POST", {
          type,
          position,
          data: { label, ...size },
          ...(size && { style: size }),
        }),
      )
      return response.ok ? response.json() : null
    },
    [workflowId],
  )

  const handleAddNode = useCallback(
    async (type: NodeType, position?: Position) => {
      if (!workflowId || !workflow) return
      const previous = workflow
      const { x, y } =
        position ?? screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 })
      let posX = Math.round(x / GRID_SIZE) * GRID_SIZE
      let posY = Math.round(y / GRID_SIZE) * GRID_SIZE
      while (
        workflow.nodes.some(
          (n) => Math.abs(n.position.x - posX) < 10 && Math.abs(n.position.y - posY) < 10,
        )
      ) {
        posX += GRID_SIZE * 2
        posY += GRID_SIZE * 2
      }

      const node = await createNode(type, { x: posX, y: posY })
      if (node) {
        onAdded([node.id])
        saveToHistory(previous)
      }
      mutateWorkflow(workflowId)
    },
    [
      workflowId,
      workflow,
      saveToHistory,
      mutateWorkflow,
      screenToFlowPosition,
      onAdded,
      createNode,
    ],
  )

  /** Adds a node to the right of another one, and connects them. */
  const handleAddNext = useCallback(
    async (sourceId: string, type: NodeType) => {
      if (!workflowId || !workflow) return
      const previous = workflow
      const node = await createNode(type, placeAfter(sourceId, workflow.nodes))
      if (node) {
        const connection = await safeFetch(
          "Could not connect the nodes",
          `/api/workflows/${workflowId}/connections`,
          jsonBody("POST", { sourceId, targetId: node.id }),
        )
        const isBranch = workflow.nodes.some((n) => n.id === sourceId && n.type === "condition")
        // A selected branch without a label asks for it.
        const branch: Connection | null = isBranch && connection.ok ? await connection.json() : null
        onAdded(branch ? [node.id, branch.id] : [node.id])
        saveToHistory(previous)
      }
      mutateWorkflow(workflowId)
    },
    [workflowId, workflow, saveToHistory, mutateWorkflow, onAdded, createNode],
  )

  const handleStartWithAgent = useCallback(async () => {
    if (!workflowId || !workflow) return
    const previous = workflow
    const response = await safeFetch(
      "Could not add the nodes",
      `/api/workflows/${workflowId}/paste`,
      jsonBody("POST", FIRST_WORKFLOW),
    )
    if (response.ok) {
      const { nodeIds }: { nodeIds: string[] } = await response.json()
      onAdded([nodeIds[1]])
      onArranged()
      saveToHistory(previous)
    }
    mutateWorkflow(workflowId)
  }, [workflowId, workflow, saveToHistory, mutateWorkflow, onAdded, onArranged])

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
    handleAddNext,
    handleStartWithAgent,
    handleAddFrame,
    handleAutoLayout,
    handleDelete,
    handleSaveVersion,
  }
}
