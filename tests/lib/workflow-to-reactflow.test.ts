import { describe, it, expect } from "vitest"
import { inFlowOrder, workflowConnectionsToEdges } from "@/lib/builder/workflow-to-reactflow"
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

describe("inFlowOrder", () => {
  const orderOf = (types: WorkflowNode["type"][], lines: [number, number][]) =>
    inFlowOrder(
      types.map((type, i) => ({
        id: `${i}`,
        type,
        position: { x: 0, y: 0 },
        data: { label: "" },
      })),
      lines.map(([from, to], i) => ({ id: `c${i}`, sourceId: `${from}`, targetId: `${to}` })),
    )
      .map(({ id }) => id)
      .join("")

  it("goes step by step from the Start, with the frames first and the loose nodes last", () => {
    const types = ["end", "mcp", "agent", "condition", "start", "agent", "frame"] as const
    const lines: [number, number][] = [
  it("goes once to a node with two ways to it", () => {
    // 22 times: two branches that meet again. Without the rule, the time doubles with each one.
    const types: WorkflowNode["type"][] = ["start"]
    const lines: [number, number][] = []
    for (let i = 0; i < 22 * 3; i += 3) {
      types.push("agent", "agent", "condition")
      lines.push([i, i + 1], [i, i + 2], [i + 1, i + 3], [i + 2, i + 3])
    }
    expect(orderOf(types, lines)).toBe(types.map((_, i) => i).join(""))
  })

      [4, 3],
      [3, 5],
      [3, 2],
      [5, 0],
      [2, 0],
    ]
    expect(orderOf([...types], lines)).toBe("6435201")
  })

  it("ends in a circle", () => {
    expect(
      orderOf(
        ["start", "agent", "mcp"],
        [
          [0, 1],
          [1, 2],
          [2, 1],
        ],
      ),
    ).toBe("012")
  })
})
