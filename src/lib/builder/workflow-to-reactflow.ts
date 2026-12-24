import type { Node, Edge } from "@xyflow/react"
import { NODE_TYPES } from "@/components/builder/node-types"
import type { WorkflowNode, Connection, NodeData } from "@/lib/workflow-types"

export type WorkflowNodeType = WorkflowNode["type"]

const edgeColor = (node: WorkflowNode | undefined) =>
  `var(--${(NODE_TYPES[node?.type ?? "agent"] ?? NODE_TYPES.agent).colorToken})`

/**
 * The order of the Tab key: step by step from the Start, and then the nodes without a way to them.
 * Frames come first, because React Flow needs a frame before its nodes.
 */
export function inFlowOrder(nodes: WorkflowNode[], connections: Connection[]): WorkflowNode[] {
  const ordered = new Set(nodes.filter(({ type }) => type === "frame"))
  const visit = (step: WorkflowNode[]) => {
    const newNodes = [...new Set(step)].filter((node) => !ordered.has(node))
    newNodes.forEach((node) => ordered.add(node))
    if (newNodes.length === 0) return
    const targetIds = newNodes.flatMap(({ id }) =>
      connections.filter(({ sourceId }) => sourceId === id).map(({ targetId }) => targetId),
    )
    visit(targetIds.flatMap((id) => nodes.find((node) => node.id === id) ?? []))
  }
  visit(nodes.filter(({ type }) => type === "start"))
  return [...ordered, ...nodes.filter((node) => !ordered.has(node))]
}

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
