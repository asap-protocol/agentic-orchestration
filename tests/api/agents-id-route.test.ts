import { describe, it, expect, vi, beforeEach } from "vitest"
import { DELETE, GET, PATCH } from "@/app/api/agents/[id]/route"
import { GET as LIST, POST } from "@/app/api/agents/route"

const { workspaceMock } = vi.hoisted(() => ({ workspaceMock: vi.fn() }))
vi.mock("@/lib/db/workspaces", () => ({ getCurrentWorkspace: () => workspaceMock() }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: async () => null }))

const signedInTo = (id: string) => workspaceMock.mockResolvedValue({ id, name: id })
const context = (id: string) => ({ params: Promise.resolve({ id }) })
const send = (method: string, body?: unknown) =>
  new Request("http://localhost/api/agents", {
    method,
    body: body ? JSON.stringify(body) : undefined,
  })

const input = { name: "Alice's agent", model: "gpt-4o", systemPrompt: "Secret plan", tools: ["a"] }

async function createAgentIn(workspaceId: string) {
  signedInTo(workspaceId)
  return (await POST(send("POST", input))).json()
}

describe("api/agents without a session", () => {
  beforeEach(() => workspaceMock.mockResolvedValue(null))

  it.each([
    ["GET", () => GET(send("GET"), context("research-agent"))],
    ["PATCH", () => PATCH(send("PATCH", { name: "Hijacked" }), context("research-agent"))],
    ["DELETE", () => DELETE(send("DELETE"), context("research-agent"))],
    ["LIST", () => LIST()],
    ["POST", () => POST(send("POST", input))],
  ])("answers 401 to %s", async (_method, call) => {
    expect((await call()).status).toBe(401)
  })
})

describe("api/agents of two workspaces", () => {
  it("hides, protects and keeps the agent of the other workspace", async () => {
    const agent = await createAgentIn("ws-alice")

    signedInTo("ws-bob")
    const bobSees = await (await LIST()).json()
    expect(bobSees.map((row: { id: string }) => row.id)).not.toContain(agent.id)
    expect((await GET(send("GET"), context(agent.id))).status).toBe(404)
    expect((await PATCH(send("PATCH", { name: "x" }), context(agent.id))).status).toBe(404)
    expect((await DELETE(send("DELETE"), context(agent.id))).status).toBe(404)

    signedInTo("ws-alice")
    expect(await (await GET(send("GET"), context(agent.id))).json()).toMatchObject(input)
  })
})

describe("api/agents input", () => {
  it("changes only the fields in the body", async () => {
    const agent = await createAgentIn("ws-update")
    const res = await PATCH(send("PATCH", { name: "New", id: "other" }), context(agent.id))
    expect(await res.json()).toMatchObject({ ...input, id: agent.id, name: "New" })
  })

  it("names the wrong field", async () => {
    signedInTo("ws-alice")
    const res = await POST(send("POST", { ...input, name: " " }))
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(/^Invalid name: /)
  })
})
