import { describe, it, expect, vi, beforeEach } from "vitest"
import { POST } from "@/app/api/workflows/[id]/execute/route"
import { createWorkflow } from "@/lib/db/workflows"
import { executionStore } from "@/lib/execution-store"
import type { WorkflowExecution } from "@/lib/workflow-types"

const { workspaceMock } = vi.hoisted(() => ({ workspaceMock: vi.fn() }))
vi.mock("@/lib/db/workspaces", () => ({ getCurrentWorkspace: () => workspaceMock() }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: async () => null }))

async function run(body: unknown, headers: HeadersInit = {}) {
  const { id } = await createWorkflow("local", {
    name: "Test",
    description: "",
    nodes: (["start", "guardrail", "mcp", "end"] as const).map((type) => ({
      id: `my-${type}`,
      type,
      position: { x: 0, y: 0 },
      data: { label: type },
    })),
    connections: [
      { id: "c1", sourceId: "my-start", targetId: "my-guardrail" },
      { id: "c2", sourceId: "my-guardrail", targetId: "my-mcp" },
      { id: "c3", sourceId: "my-mcp", targetId: "my-end" },
    ],
  })
  const request = new Request("http://localhost", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  })
  return POST(request as never, { params: Promise.resolve({ id }) })
}

beforeEach(() => workspaceMock.mockResolvedValue({ id: "local", name: "local" }))

describe("api/workflows/[id]/execute", () => {
  it("keeps the correlation id with the run", async () => {
    const res = await run({ input: "hi", correlation_id: "trace-1" })
    expect(res.status).toBe(200)
    const execution = await res.json()
    expect(execution).toMatchObject({ status: "completed", correlationId: "trace-1" })
    expect((await executionStore.getExecution(execution.id))?.correlationId).toBe("trace-1")
  })

  it("sends one JSON line for each step, when the client asks for it", async () => {
    const res = await run({ input: "hi" }, { Accept: "application/x-ndjson" })
    const lines = (await res.text()).trimEnd().split("\n")
    const updates: WorkflowExecution[] = lines.map((line) => JSON.parse(line))

    expect(updates.map(({ status, currentNodeId }) => [status, currentNodeId])).toEqual([
      ["running", "my-guardrail"],
      ["running", "my-mcp"],
      ["completed", "my-end"],
    ])
    const last = updates.at(-1)!
    expect(last.logs.map(({ nodeId }) => nodeId)).toEqual([
      "my-start",
      "my-guardrail",
      "my-mcp",
      "my-end",
    ])
    expect((await executionStore.getExecution(last.id))?.status).toBe("completed")
  })

  it("finishes the run when the client goes away", async () => {
    const updateExecution = vi.spyOn(executionStore, "updateExecution")
    const res = await run({ input: "hi" }, { Accept: "application/x-ndjson" })
    await res.body!.cancel()
    await vi.waitFor(() =>
      expect(updateExecution.mock.lastCall?.[1]).toMatchObject({ status: "completed" }),
    )
  })

  it("runs without a correlation id", async () => {
    const res = await run({ input: "hi" })
    expect(res.status).toBe(200)
    expect(await res.json()).not.toHaveProperty("correlationId")
  })

  it.each([
    ["a number", 7],
    ["an empty text", ""],
    ["more than 128 characters", "x".repeat(129)],
  ])("answers 400 to a correlation id that is %s", async (_, correlation_id) => {
    const res = await run({ input: "hi", correlation_id })
    expect(res.status).toBe(400)
    expect((await res.json()).error).toContain("correlation_id")
  })
})
