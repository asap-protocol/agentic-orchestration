import { applyAutoLayout } from "@/lib/auto-layout"
import type { WorkflowTemplate } from "@/lib/workflow-templates"

/** The nodes and the connections of a template, arranged as in the workflow that comes from it. */
export function templateGraph(template: Pick<WorkflowTemplate, "nodes" | "connections">) {
  const connections = template.connections.map((connection, i) => ({
    ...connection,
    id: `conn-${i}`,
  }))
  const nodes = template.nodes.map((node, i) => ({
    ...node,
    id: `node-${i}`,
    position: { x: 0, y: 0 },
  }))
  return { nodes: applyAutoLayout(nodes, connections), connections }
}
