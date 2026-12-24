import { describe, expect, it, vi } from "vitest"
import { generateText } from "ai"
import { WorkflowExecutor } from "@/lib/workflow-executor"
import type { NodeType, Workflow } from "@/lib/workflow-types"

vi.mock("ai", () => ({ generateText: vi.fn() }))

/** Start, the given nodes one after the other, and End. */
function workflowOf(...types: NodeType[]): Workflow {
  const ids = ["start", ...types, "end"]
  return {
    id: "wf-1",
    name: "Test",
    description: "",
    nodes: ids.map((id) => ({
      id,
      type: id as NodeType,
      position: { x: 0, y: 0 },
      data: { label: id },
    })),
    connections: ids.slice(1).map((id, i) => ({ id: `c${i}`, sourceId: ids[i], targetId: id })),
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  }
}

describe("WorkflowExecutor", () => {
  it("records when a run failed, so its duration is known", async () => {
    vi.mocked(generateText).mockRejectedValue(new Error("no model"))
    const run = await new WorkflowExecutor(workflowOf("agent"), "hi").execute()

    expect(run.status).toBe("failed")
    expect(run.completedAt).toBeInstanceOf(Date)
  })

  it("marks the steps that did no real work", async () => {
    const steps: NodeType[] = ["guardrail", "user-approval", "mcp", "file-search"]
    const run = await new WorkflowExecutor(workflowOf(...steps), "hi").execute()

    expect(run.status).toBe("completed")
    expect(run.logs.filter((log) => log.simulated).map((log) => log.nodeId)).toEqual(steps)
    expect(run.logs.some((log) => log.data)).toBe(false)
  })

  it("fails a run that goes in a circle, and names the steps of the circle", async () => {
    const workflow = workflowOf("mcp", "guardrail", "file-search")
    workflow.connections[3].targetId = "guardrail"
    let updates = 0
    const run = await new WorkflowExecutor(workflow, "hi", () => {
      // A run without an end also blocks the timer that stops a slow test.
      if (++updates > 100) throw new Error("The run did not stop")
    }).execute()

    expect(run.status).toBe("failed")
    expect(run.completedAt).toBeInstanceOf(Date)
    expect(run.logs.at(-1)?.message).toContain("guardrail → file-search → guardrail")
    expect(run.logs.filter((log) => log.simulated).map((log) => log.nodeId)).toEqual([
      "mcp",
      "guardrail",
      "file-search",
    ])
  })
})
