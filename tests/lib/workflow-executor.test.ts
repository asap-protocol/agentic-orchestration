import { describe, expect, it, vi } from "vitest"
import { generateText } from "ai"
import { WorkflowExecutor } from "@/lib/workflow-executor"
import { workflowTemplates } from "@/lib/workflow-templates"
import type { NodeType, Workflow } from "@/lib/workflow-types"

vi.mock("ai", async (importActual) => ({
  ...(await importActual<typeof import("ai")>()),
  generateText: vi.fn(),
}))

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

  it("gives an agent only the tool that does real work", async () => {
    vi.mocked(generateText).mockResolvedValue({ text: "4" } as never)
    const workflow = workflowOf("agent")
    workflow.nodes[1].data.tools = ["web-search", "calculate"]
    await new WorkflowExecutor(workflow, "2 + 2").execute()

    const { calculate, ...others } = vi.mocked(generateText).mock.lastCall![0].tools!
    expect(others).toEqual({})
    expect(await calculate.execute!({ expression: "2 + 2" }, {} as never)).toMatchObject({
      result: 4,
    })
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
      if (++updates > 1000) throw new Error("The run did not stop")
    }).execute()

    expect(run.status).toBe("failed")
    expect(run.completedAt).toBeInstanceOf(Date)
    expect(run.logs.at(-1)?.message).toMatch(
      /10 times.*(guardrail → file-search → guardrail|file-search → guardrail → file-search)/,
    )
  })

  it("does not count a long workflow as a circle", async () => {
    const workflow = workflowOf("mcp")
    const [start, end] = [workflow.nodes[0], workflow.nodes[2]]
    const steps = Array.from({ length: 60 }, (_, i) => ({ ...workflow.nodes[1], id: `mcp-${i}` }))
    workflow.nodes = [start, ...steps, end]
    workflow.connections = workflow.nodes
      .slice(1)
      .map(({ id }, i) => ({ id: `c${i}`, sourceId: workflow.nodes[i].id, targetId: id }))

    expect((await new WorkflowExecutor(workflow, "hi").execute()).status).toBe("completed")

    // Also when a condition sends the run back to the first of these steps, and later to the End.
    workflow.nodes.push(...workflowOf("agent", "condition").nodes.slice(1, 3))
    workflow.connections.at(-1)!.targetId = "agent"
    workflow.connections.push(
      { id: "to-condition", sourceId: "agent", targetId: "condition" },
      { id: "again", sourceId: "condition", targetId: "mcp-0", label: "again" },
      { id: "leave", sourceId: "condition", targetId: "end", label: "else" },
    )
    for (const text of ["again", "again", "good"]) {
      vi.mocked(generateText).mockResolvedValueOnce({ text } as never)
    }
    const run = await new WorkflowExecutor(workflow, "hi").execute()
    expect(run.logs.at(-1)?.message).toBe("Workflow execution completed")
  })
})

describe("WorkflowExecutor conditions", () => {
  /** Start → condition → one step for each label. */
  async function branchOf(output: string, labels: (string | undefined)[]) {
    const workflow = workflowOf("condition")
    workflow.nodes.push(
      ...labels.map((label, i) => ({
        id: `branch-${i}`,
        type: "mcp" as const,
        position: { x: 0, y: 0 },
        data: { label: `Step ${label}` },
      })),
    )
    workflow.connections = [
      workflow.connections[0],
      ...labels.map((label, i) => ({
        id: `b${i}`,
        sourceId: "condition",
        targetId: `branch-${i}`,
        label,
      })),
    ]
    const run = await new WorkflowExecutor(workflow, output).execute()
    const step = run.logs.find(({ nodeId }) => nodeId.startsWith("branch-"))
    return { run, label: step && labels[Number(step.nodeId.replace("branch-", ""))] }
  }

  it.each([
    ["billing", ["technical", "billing"], "billing"],
    ["It is a Billing question.", ["technical", "billing"], "billing"],
    ["review-needed: it is not safe", ["safe", "review"], "review"],
    ["unsafe", ["safe", "else"], "else"],
    ["general", ["technical", "billing", "else"], "else"],
    ["somewhere else, a billing case", ["else", "billing"], "billing"],
    ["review needed", ["review", "review needed"], "review needed"],
    ["É uma dúvida técnica", ["vida", "técnica"], "técnica"],
    ["costs (USD)", ["(usd)", "else"], "(usd)"],
  ])("%s with %j goes to %s", async (output, labels, expected) => {
    expect((await branchOf(output, labels)).label).toBe(expected)
  })

  it("fails when no label matches, and names the output and the labels", async () => {
    const { run, label } = await branchOf("general", ["technical", undefined])

    expect(label).toBeUndefined()
    expect(run.status).toBe("failed")
    expect(run.logs.at(-1)).toMatchObject({ nodeId: "condition", type: "error" })
    expect(run.logs.at(-1)?.message).toContain('"general"')
    expect(run.logs.at(-1)?.message).toContain("technical")
  })

  it.each([
    ["My invoice is wrong", "billing", "Billing Support Agent"],
    ["The app crashes", "technical", "Technical Support Agent"],
    ["Where is your office?", "general", "General Support Agent"],
  ])("Customer Support sends “%s” to its agent", async (message, classification, agent) => {
    const { nodes, connections } = workflowTemplates[0]
    vi.mocked(generateText).mockResolvedValue({ text: classification } as never)
    const run = await new WorkflowExecutor(
      {
        ...workflowOf(),
        nodes: nodes.map((node, i) => ({ ...node, id: `node-${i}`, position: { x: 0, y: 0 } })),
        connections: connections.map((connection, i) => ({ ...connection, id: `c${i}` })),
      },
      message,
    ).execute()

    expect(run.status).toBe("completed")
    const agents = run.logs.filter(({ type, data }) => type === "success" && data)
    expect(nodes[Number(agents.at(-1)?.nodeId.replace("node-", ""))].data.label).toBe(agent)
  })
})
