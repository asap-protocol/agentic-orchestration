import { describe, expect, it } from "vitest"
import { activeConnectionId, nodeRunStates, runSteps } from "@/lib/builder/run-state"
import type { NodeType, WorkflowExecution, WorkflowNode } from "@/lib/workflow-types"

const nodes: WorkflowNode[] = (["start", "agent", "mcp", "end", "frame"] as NodeType[]).map(
  (type) => ({ id: type, type, position: { x: 0, y: 0 }, data: { label: type } }),
)
const connections = [
  { id: "c1", sourceId: "start", targetId: "agent" },
  { id: "c2", sourceId: "mcp", targetId: "agent" },
]

function runOf(
  status: WorkflowExecution["status"],
  currentNodeId: string,
  loggedIds: string[],
): WorkflowExecution {
  return {
    id: "run",
    workflowId: "wf",
    status,
    startedAt: new Date(),
    currentNodeId,
    context: { input: "", variables: {}, messages: [] },
    logs: loggedIds.map((nodeId, i) => ({
      id: `${i}`,
      nodeId,
      timestamp: new Date(),
      type: "info",
      message: "",
    })),
  }
}

describe("run state", () => {
  it("shows the step that works now, and the line into it", () => {
    const run = runOf("running", "agent", ["start"])
    expect(Object.fromEntries(nodeRunStates(run, nodes))).toEqual({
      start: "done",
      agent: "running",
    })
    expect(activeConnectionId(run, connections)).toBe("c1")
    expect(runSteps(run).map(({ nodeId, logs }) => [nodeId, logs.map(({ id }) => id)])).toEqual([
      ["start", ["0"]],
      ["agent", []],
    ])
  })

  it("shows the failed step, the steps that the run did not reach, and no active line", () => {
    const run = runOf("failed", "agent", ["start", "agent"])
    expect(Object.fromEntries(nodeRunStates(run, nodes))).toEqual({
      start: "done",
      agent: "failed",
      mcp: "not-reached",
      end: "not-reached",
    })
    expect(activeConnectionId(run, connections)).toBeUndefined()
  })

  it("keeps one entry for each visit in a loop", () => {
    const run = runOf("completed", "end", ["start", "agent", "agent", "mcp", "agent", "end"])
    expect(runSteps(run).map(({ nodeId, logs }) => [nodeId, logs.length])).toEqual([
      ["start", 1],
      ["agent", 2],
      ["mcp", 1],
      ["agent", 1],
      ["end", 1],
    ])
  })
})
