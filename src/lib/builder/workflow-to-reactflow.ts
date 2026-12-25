import type { Node, Edge } from "@xyflow/react"
import { FRAME_SIZE } from "@/lib/auto-layout"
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

/** For a screen reader, for example "Agent, Classifier Agent, step 2 of 5". */
function nodeName({ id, type, data: { label } }: WorkflowNode, steps: WorkflowNode[]) {
  const names = [...new Set([NODE_TYPES[type].label, label])]
  const step = steps.findIndex((node) => node.id === id) + 1
  if (step > 0) names.push(`step ${step} of ${steps.length}`)
  return names.join(", ")
}

/** `nodes` are in the order of the flow. */
export function workflowNodesToReactFlow(
  nodes: WorkflowNode[],
): Node<NodeData, WorkflowNodeType>[] {
  const steps = (nodes || []).filter(({ type }) => type !== "frame")
  return (nodes || []).map((n) => {
    const base = {
      id: n.id,
      type: n.type,
      ariaLabel: nodeName(n, steps),
      position: n.position,
      data: n.data,
      selected: n.selected,
    }
    if (n.parentId) {
      return { ...base, parentId: n.parentId, extent: "parent" as const }
    }
    if (n.type === "frame" && n.style) {
      return { ...base, style: { ...FRAME_SIZE, ...n.style } }
    }
    return base
  })
}

export interface WorkflowConnectionsToEdgesOptions {
  nodes?: WorkflowNode[]
}

export function workflowConnectionsToEdges(
  connections: Connection[],
  options: WorkflowConnectionsToEdgesOptions = {},
): Edge[] {
  const { nodes = [] } = options
  const nodeMap = new Map(nodes.map((n) => [n.id, n]))

  return (connections || []).map((c) => {
    const source = nodeMap.get(c.sourceId)
    const target = nodeMap.get(c.targetId)

    return {
      id: c.id,
      source: c.sourceId,
      target: c.targetId,
      sourceHandle: c.sourceHandle ?? "output",
      targetHandle: c.targetHandle ?? "input",
      type: "gradient",
      label: c.label,
      ariaLabel: `Connection from ${source?.data.label} to ${target?.data.label}`,
      data: { sourceColor: edgeColor(source), targetColor: edgeColor(target) },
    }
  })
}
