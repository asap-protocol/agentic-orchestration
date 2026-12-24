import { describe, it, expect, vi, beforeEach } from "vitest"
import { POST } from "@/app/api/workflows/[id]/execute/route"
import { createWorkflow } from "@/lib/db/workflows"
import { executionStore } from "@/lib/execution-store"

const { workspaceMock } = vi.hoisted(() => ({ workspaceMock: vi.fn() }))
vi.mock("@/lib/db/workspaces", () => ({ getCurrentWorkspace: () => workspaceMock() }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: async () => null }))

async function run(body: unknown) {
  const { id } = await createWorkflow("local", {
    name: "Test",
    description: "",
    nodes: [{ id: "start", type: "start", position: { x: 0, y: 0 }, data: { label: "Start" } }],
    connections: [],
  })
  const request = new Request("http://localhost", { method: "POST", body: JSON.stringify(body) })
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
