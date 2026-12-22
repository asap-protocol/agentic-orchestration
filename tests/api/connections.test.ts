import { describe, it, expect, vi, beforeEach } from "vitest"
import { DELETE, POST } from "@/app/api/connections/route"
import { GET as LIST_CONNECTORS } from "@/app/api/connectors/route"

const { workspaceMock, supabaseMock } = vi.hoisted(() => ({
  workspaceMock: vi.fn(),
  supabaseMock: vi.fn(),
}))
vi.mock("@/lib/db/workspaces", () => ({ getCurrentWorkspace: () => workspaceMock() }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: () => supabaseMock() }))

const signedInTo = (id: string) => workspaceMock.mockResolvedValue({ id, name: id })
const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/connections", { method: "POST", body: JSON.stringify(body) }),
  )
const disconnect = (query: string) =>
  DELETE(new Request(`http://localhost/api/connections${query}`, { method: "DELETE" }))
const connectedIds = async () =>
  (await (await LIST_CONNECTORS()).json())
    .filter((connector: { connected: boolean }) => connector.connected)
    .map((connector: { id: string }) => connector.id)

const openai = { connectorId: "openai", name: "My key", apiKey: "sk-secret" }

beforeEach(() => supabaseMock.mockResolvedValue(null))

describe("api/connections", () => {
  it("answers 401 without a session", async () => {
    workspaceMock.mockResolvedValue(null)
    expect((await post(openai)).status).toBe(401)
    expect((await disconnect("?connectorId=openai")).status).toBe(401)
    expect((await LIST_CONNECTORS()).status).toBe(401)
  })

  it("connects and disconnects one workspace, and leaves the other alone", async () => {
    signedInTo("ws-bob")
    await post(openai)
    signedInTo("ws-alice")
    expect(await connectedIds()).toEqual([])
    expect((await post(openai)).status).toBe(201)
    expect(await connectedIds()).toEqual(["openai"])

    await disconnect("?connectorId=openai")
    expect(await connectedIds()).toEqual([])
    signedInTo("ws-bob")
    expect(await connectedIds()).toEqual(["openai"])
  })

  it("never sends the key back, and stores it encrypted", async () => {
    signedInTo("ws-alice")
    vi.stubEnv("AUTH_SECRET", "test-auth-secret")
    const insert = vi.fn().mockResolvedValue({ error: null })
    supabaseMock.mockResolvedValue({ from: () => ({ insert }) })

    expect(await (await post(openai)).text()).not.toContain("sk-secret")
    expect(insert).toHaveBeenCalledOnce()
    expect(JSON.stringify(insert.mock.calls)).not.toContain("sk-secret")
    vi.unstubAllEnvs()
  })

  it.each([
    [{ ...openai, connectorId: "slack" }, /^Invalid connectorId: /],
    [{ ...openai, apiKey: " " }, /^Invalid apiKey: /],
  ])("rejects a body that cannot become a connection", async (body, message) => {
    signedInTo("ws-alice")
    const res = await post(body)
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(message)
  })
})
