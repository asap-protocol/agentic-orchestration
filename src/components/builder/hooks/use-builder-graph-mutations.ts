"use client"

import { toast } from "sonner"
import { useCallback, useEffect, useRef, useState } from "react"
import type { Connection as ReactFlowConnection, Node, XYPosition } from "@xyflow/react"
import type { Connection, NodeType, Position, Workflow, WorkflowNode } from "@/lib/workflow-types"
import type { WorkflowNodeData } from "../canvas-node"
import { GRID_SIZE } from "../builder-constants"
import { NODE_TYPES } from "../node-types"
import { safeFetch } from "../safe-fetch"
import { inTurn, type ChangeWorkflow } from "../workflow-edits"
import { COLUMN_WIDTH, FRAME_SIZE, NODE_SIZE } from "@/lib/auto-layout"
import { agentWorkflow } from "@/lib/builder/agent-workflow"
import { showUndoToast } from "./use-builder-history"
import { jsonBody } from "@/lib/fetch-json"
import { mutate } from "swr"

type MovedNode = Pick<Node, "id" | "position">

const NUDGE_SAVE_DELAY_MS = 400

const without = (nodes: MovedNode[], others: MovedNode[]) =>
  nodes.filter(({ id }) => !others.some((other) => other.id === id))

/** A new branch of it asks for its label, when the branch is selected. */
export const isCondition = ({ nodes }: Workflow, nodeId: string) =>
  nodes.some(({ id, type }) => id === nodeId && type === "condition")

/** The first free place to the right of a node, from its own height down. */
function placeAfter(source: WorkflowNode, nodes: WorkflowNode[]): Position {
  const onCanvas = (node: WorkflowNode): Position => {
    const parent = nodes.find(({ id }) => id === node.parentId)
    return {
      x: node.position.x + (parent?.position.x ?? 0),
      y: node.position.y + (parent?.position.y ?? 0),
    }
  }
  const from = onCanvas(source)
  const place = { x: from.x + COLUMN_WIDTH, y: from.y }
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
  workflowId: string
  /** What the canvas shows. The server can have an older one. */
  workflow: Workflow | null | undefined
  editWorkflow: ChangeWorkflow
  screenToFlowPosition: (position: XYPosition) => XYPosition
  /** Selects the new nodes or connections. */
  onAdded: (ids: string[]) => void
  onArranged: () => void
  /** Hides nodes and connections while the server deletes them, or shows them again. */
  onDeleting: (ids: string[], isDeleting: boolean) => void
  onUndo: () => void
}) {
  const {
    workflowId,
    workflow,
    editWorkflow,
    screenToFlowPosition,
    onAdded,
    onArranged,
    onDeleting,
    onUndo,
  } = options

  const layoutTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const [isLayoutTransitioning, setIsLayoutTransitioning] = useState(false)
  useEffect(() => () => clearTimeout(layoutTimerRef.current), [])

  /** Without a frame, takes the node out of the frame that it is in. */
  const handleSetFrame = useCallback(
    (nodeId: string, frameId: string | null) =>
      editWorkflow(async () => {
        const { ok } = await safeFetch(
          frameId
            ? "Could not add the node to the frame"
            : "Could not remove the node from the frame",
          `/api/workflows/${workflowId}/nodes/${nodeId}`,
          jsonBody("PATCH", { parentId: frameId }),
        )
        if (ok) toast.success(frameId ? "Node added to frame" : "Node removed from frame")
        return ok
      }),
    [workflowId, editWorkflow],
  )

  const handleFrameLabelChange = useCallback(
    (nodeId: string, label: string) =>
      editWorkflow(async ({ nodes }) => {
        const node = nodes.find(({ id }) => id === nodeId)
        if (!node) return false
        const { ok } = await safeFetch(
          "Could not rename the frame",
          `/api/workflows/${workflowId}/nodes/${nodeId}`,
          jsonBody("PATCH", { data: { ...node.data, label } }),
        )
        return ok
      }),
    [workflowId, editWorkflow],
  )

  /** Resolves to null when the server has no copy. */
  const createConnection = useCallback(
    async (connection: Omit<Connection, "id">): Promise<Connection | null> => {
      const response = await safeFetch(
        "Could not connect the nodes",
        `/api/workflows/${workflowId}/connections`,
        jsonBody("POST", connection),
      )
      return response.ok ? response.json() : null
    },
    [workflowId],
  )

  const handleConnect = useCallback(
    ({ source, target, sourceHandle, targetHandle }: ReactFlowConnection) =>
      editWorkflow(async (saved) => {
        const connection = await createConnection({
          sourceId: source,
          targetId: target,
          sourceHandle: sourceHandle ?? undefined,
          targetHandle: targetHandle ?? undefined,
        })
        if (connection && isCondition(saved, source)) onAdded([connection.id])
        return connection !== null
      }),
    [editWorkflow, onAdded, createConnection],
  )

  const handleBranchLabelChange = useCallback(
    (connectionId: string, label: string) =>
      editWorkflow(async () => {
        const { ok } = await safeFetch(
          "Could not change the label",
          `/api/workflows/${workflowId}/connections/${connectionId}`,
          jsonBody("PATCH", { label }),
        )
        return ok
      }),
    [workflowId, editWorkflow],
  )

  /** Nodes that the arrow keys moved. They save together when the user stops, as one undo step. */
  const [nudgedNodes, setNudgedNodes] = useState<MovedNode[]>([])
  const handleNodesNudged = useCallback((nodes: MovedNode[]) => {
    setNudgedNodes((earlier) => [...without(earlier, nodes), ...nodes])
  }, [])

  /**
   * Saves the place of the nodes that are not where the workflow has them.
   * shortcut: one request per node. The rate limit is 20 in 10 seconds, so a move of more nodes
   * needs one request for all of them.
   */
  const handleNodesMoved = useCallback(
    async (nodes: MovedNode[]) => {
      setNudgedNodes((earlier) => without(earlier, nodes))
      const places = new Map<string, Position>()
      for (const { id, position } of nodes) {
        const x = Math.round(position.x / GRID_SIZE) * GRID_SIZE
        const y = Math.round(position.y / GRID_SIZE) * GRID_SIZE
        const shown = workflow?.nodes.find((node) => node.id === id)?.position
        if (shown && (shown.x !== x || shown.y !== y)) places.set(id, { x, y })
      }
      if (places.size === 0) return
      await editWorkflow(
        async (saved) => {
          // An earlier change can have deleted some of them.
          const moved = saved.nodes.filter(({ id }) => places.has(id))
          const responses = await Promise.all(
            moved.map(({ id }) =>
              safeFetch(
                "Could not move the node",
                `/api/workflows/${workflowId}/nodes/${id}`,
                jsonBody("PATCH", { position: places.get(id) }),
              ),
            ),
          )
          return responses.some(({ ok }) => ok)
        },
        (shown) => ({
          ...shown,
          nodes: shown.nodes.map((node) => ({
            ...node,
            position: places.get(node.id) ?? node.position,
          })),
        }),
      )
    },
    [workflowId, workflow, editWorkflow],
  )

  useEffect(() => {
    if (nudgedNodes.length === 0) return
    const timer = setTimeout(() => void handleNodesMoved(nudgedNodes), NUDGE_SAVE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [nudgedNodes, handleNodesMoved])

  /** Resolves to null when the server has no copy. */
  const createNode = useCallback(
    async (type: NodeType, position: Position): Promise<WorkflowNode | null> => {
      const typeLabel = NODE_TYPES[type].label
      const label = type === "agent" || type === "frame" ? `New ${typeLabel}` : typeLabel
      const size = type === "frame" && FRAME_SIZE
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
    (type: NodeType, position?: Position) => {
      const { x, y } =
        position ?? screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 })
      return editWorkflow(async ({ nodes }) => {
        let posX = Math.round(x / GRID_SIZE) * GRID_SIZE
        let posY = Math.round(y / GRID_SIZE) * GRID_SIZE
        while (
          nodes.some(
            (n) => Math.abs(n.position.x - posX) < 10 && Math.abs(n.position.y - posY) < 10,
          )
        ) {
          posX += GRID_SIZE * 2
          posY += GRID_SIZE * 2
        }
        const node = await createNode(type, { x: posX, y: posY })
        if (node) onAdded([node.id])
        return node !== null
      })
    },
    [editWorkflow, screenToFlowPosition, onAdded, createNode],
  )

  /** Adds a node to the right of another one, and connects them. */
  const handleAddNext = useCallback(
    (sourceId: string, type: NodeType) =>
      editWorkflow(async (saved) => {
        const source = saved.nodes.find(({ id }) => id === sourceId)
        const node = source && (await createNode(type, placeAfter(source, saved.nodes)))
        if (!node) return false
        const connection = await createConnection({ sourceId, targetId: node.id })
        const isBranch = connection && isCondition(saved, sourceId)
        onAdded(isBranch ? [node.id, connection.id] : [node.id])
        return true
      }),
    [editWorkflow, onAdded, createNode, createConnection],
  )

  const handleStartWithAgent = useCallback(
    () =>
      editWorkflow(async () => {
        const response = await safeFetch(
          "Could not add the nodes",
          `/api/workflows/${workflowId}/paste`,
          jsonBody("POST", agentWorkflow({ label: "New Agent" })),
        )
        if (!response.ok) return false
        const { nodeIds }: { nodeIds: string[] } = await response.json()
        onAdded([nodeIds[1]])
        onArranged()
        return true
      }),
    [workflowId, editWorkflow, onAdded, onArranged],
  )

  const handleAddFrame = useCallback(() => {
    handleAddNode("frame")
  }, [handleAddNode])

  const handleAutoLayout = useCallback(async () => {
    clearTimeout(layoutTimerRef.current)
    setIsLayoutTransitioning(true)
    const isArranged = await editWorkflow(async () => {
      const response = await safeFetch(
        "Could not arrange the nodes",
        `/api/workflows/${workflowId}/auto-layout`,
        { method: "POST" },
      )
      if (!response.ok) return false
      onArranged()
      toast.success("Nodes arranged")
      return response.json()
    })
    const transitionMs = isArranged ? 450 : 0
    layoutTimerRef.current = setTimeout(() => setIsLayoutTransitioning(false), transitionMs)
  }, [workflowId, editWorkflow, onArranged])

  const handleDelete = useCallback(
    async (nodeIds: string[], connectionIds: string[] = []) => {
      const ids = [...nodeIds, ...connectionIds]
      if (ids.length === 0) return
      const remove = async (failure: string, path: string) =>
        (await safeFetch(failure, `/api/workflows/${workflowId}/${path}`, { method: "DELETE" })).ok
      onDeleting(ids, true)
      await editWorkflow(async ({ nodes, connections }) => {
        // An earlier change can have deleted some of them.
        const oldNodes = nodes.filter(({ id }) => nodeIds.includes(id))
        // The server deletes the connections of a node together with it.
        const otherConnections = connections.filter(
          ({ id, sourceId, targetId }) =>
            connectionIds.includes(id) &&
            !nodeIds.includes(sourceId) &&
            !nodeIds.includes(targetId),
        )
        const results = await Promise.all([
          ...oldNodes.map(({ id }) => remove("Could not delete the node", `nodes/${id}`)),
          ...otherConnections.map(({ id }) =>
            remove("Could not delete the connection", `connections/${id}`),
          ),
        ])
        if (!results.includes(true)) return false
        const label = oldNodes[0]?.data.label
        const deleted =
          ids.length > 1 ? `${ids.length} items` : label ? `"${label}"` : "the connection"
        showUndoToast(`Deleted ${deleted}`, onUndo)
        return true
      })
      // The canvas does not have the deleted ones any more. This shows the ones that stay.
      onDeleting(ids, false)
    },
    [workflowId, editWorkflow, onDeleting, onUndo],
  )

  /** Resolves to false when the server has no copy. */
  const handleSaveVersion = useCallback(
    (description: string) =>
      inTurn(async () => {
        const url = `/api/workflows/${workflowId}/versions`
        const init = jsonBody("POST", { description })
        const { ok } = await safeFetch("Could not save the version", url, init)
        if (ok) {
          toast.success("Version saved")
          void mutate(url)
        }
        return ok
      }),
    [workflowId],
  )

  return {
    isLayoutTransitioning,
    handleSetFrame,
    handleFrameLabelChange,
    handleConnect,
    handleBranchLabelChange,
    handleNodesMoved,
    handleNodesNudged,
    nudgedNodes,
    handleAddNode,
    handleAddNext,
    handleStartWithAgent,
    handleAddFrame,
    handleAutoLayout,
    handleDelete,
    handleSaveVersion,
  }
}
