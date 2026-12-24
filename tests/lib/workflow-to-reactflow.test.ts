import { describe, it, expect } from "vitest"
import { workflowConnectionsToEdges } from "@/lib/builder/workflow-to-reactflow"
import type { Connection, WorkflowNode } from "@/lib/workflow-types"

const connections: Connection[] = [
  { id: "e1", sourceId: "n1", targetId: "n2" },
  { id: "e2", sourceId: "n2", targetId: "n3" },
  { id: "e3", sourceId: "n4", targetId: "n5" },
]

const nodes: WorkflowNode[] = [
  { id: "n1", type: "start", position: { x: 0, y: 0 }, data: { label: "Start" } },
  { id: "n2", type: "agent", position: { x: 100, y: 0 }, data: { label: "Agent" } },
  { id: "n3", type: "end", position: { x: 200, y: 0 }, data: { label: "End" } },
]

describe("workflowConnectionsToEdges", () => {
  it("moves only the line into the step that works now", () => {
    const runningIds = (runningEdgeId?: string) =>
      workflowConnectionsToEdges(connections, { nodes, runningEdgeId })
        .filter((edge) => edge.data?.isRunning)
        .map(({ id }) => id)
    expect(runningIds("e1")).toEqual(["e1"])
    expect(runningIds()).toEqual([])
  })

  it("colors a connection with the node types at its two ends", () => {
    const [edge] = workflowConnectionsToEdges(connections, { nodes })
    expect(edge?.data).toMatchObject({
      sourceColor: "var(--node-flow)",
      targetColor: "var(--node-agent)",
    })
  })

  it("carries the label of a condition branch", () => {
    const branch = { id: "e4", sourceId: "n2", targetId: "n3", label: "true" }
    expect(workflowConnectionsToEdges([branch], { nodes })[0]?.label).toBe("true")
  })
})
