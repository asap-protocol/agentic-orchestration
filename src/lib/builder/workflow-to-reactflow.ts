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
  runningEdgeIds?: string[]
}

/**
 * Connection ids that touch a node (as source or target). Used for run-edge highlight.
 *
 * @example
 * connectionIdsTouchingNode(connections, "n2") // ["e1", "e2"]
 */
export function connectionIdsTouchingNode(connections: Connection[], nodeId: string): string[] {
  return (connections || [])
    .filter((c) => c.sourceId === nodeId || c.targetId === nodeId)
    .map((c) => c.id)
}

/**
 * Connection ids along an ordered node visit path (consecutive pairs only).
 *
 * @example
 * connectionIdsAlongNodePath(connections, ["n1", "n2", "n3"]) // ["e1", "e2"]
 */
export function connectionIdsAlongNodePath(connections: Connection[], nodeIds: string[]): string[] {
  if (nodeIds.length < 2) return []
  const ids: string[] = []
  for (let i = 0; i < nodeIds.length - 1; i++) {
    const sourceId = nodeIds[i]
    const targetId = nodeIds[i + 1]
    const match = (connections || []).find(
      (c) => c.sourceId === sourceId && c.targetId === targetId,
    )
    if (match) ids.push(match.id)
  }
  return ids
}
export function workflowConnectionsToEdges(
  connections: Connection[],
  options: WorkflowConnectionsToEdgesOptions = {},
): Edge[] {
  const { nodes = [], runningEdgeIds = [] } = options
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))

  return (connections || []).map((c) => {
    const sourceColor = edgeColor(nodeMap.get(c.sourceId))
    const targetColor = edgeColor(nodeMap.get(c.targetId))
    const isRunning = runningEdgeIds.includes(c.id)

    return {
      id: c.id,
      source: c.sourceId,
      target: c.targetId,
      sourceHandle: c.sourceHandle ?? "output",
      targetHandle: c.targetHandle ?? "input",
      type: isRunning ? "animatedFlow" : "gradient",
      label: c.label,
      data: { sourceColor, targetColor, isRunning },
    }
  })
}
