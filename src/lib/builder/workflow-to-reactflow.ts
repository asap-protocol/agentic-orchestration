import type { Node, Edge } from "@xyflow/react"
import { NODE_TYPES } from "@/components/builder/node-types"
import type { WorkflowNode, Connection, NodeData } from "@/lib/workflow-types"

export type WorkflowNodeType = WorkflowNode["type"]

const edgeColor = (node: WorkflowNode | undefined) =>
  `var(--${(NODE_TYPES[node?.type ?? "agent"] ?? NODE_TYPES.agent).colorToken})`

export function workflowNodesToReactFlow(
  nodes: WorkflowNode[],
): Node<NodeData, WorkflowNodeType>[] {
  return (nodes || []).map((n) => {
    const base = {
      id: n.id,
      type: n.type,
      position: n.position,
      data: n.data,
      selected: n.selected,
    }
    if (n.parentId) {
      return { ...base, parentId: n.parentId, extent: "parent" as const }
    }
    if (n.type === "frame" && n.style) {
      return { ...base, style: { width: n.style.width ?? 400, height: n.style.height ?? 300 } }
    }
    return base
  })
}

export interface WorkflowConnectionsToEdgesOptions {
  nodes?: WorkflowNode[]
  /** The line into the step that works now. */
  runningEdgeId?: string
}

export function workflowConnectionsToEdges(
  connections: Connection[],
  options: WorkflowConnectionsToEdgesOptions = {},
): Edge[] {
  const { nodes = [], runningEdgeId } = options
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))

  return (connections || []).map((c) => {
    const sourceColor = edgeColor(nodeMap.get(c.sourceId))
    const targetColor = edgeColor(nodeMap.get(c.targetId))

    return {
      id: c.id,
      source: c.sourceId,
      target: c.targetId,
      sourceHandle: c.sourceHandle ?? "output",
      targetHandle: c.targetHandle ?? "input",
      type: "gradient",
      label: c.label,
      data: { sourceColor, targetColor, isRunning: c.id === runningEdgeId },
    }
  })
}
