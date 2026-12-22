import { createServer, type RequestListener, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DELETE } from "@/app/api/mcp/servers/[id]/route"
import { GET, POST } from "@/app/api/mcp/servers/route"

const { workspaceMock } = vi.hoisted(() => ({ workspaceMock: vi.fn() }))
vi.mock("@/lib/db/workspaces", () => ({ getCurrentWorkspace: () => workspaceMock() }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: async () => null }))

const signedInTo = (id: string) => workspaceMock.mockResolvedValue({ id, name: id })
const add = (body: unknown) =>
  POST(
    new Request("http://localhost/api/mcp/servers", { method: "POST", body: JSON.stringify(body) }),
  )
const remove = (id: string) =>
  DELETE(new Request("http://localhost", { method: "DELETE" }), { params: Promise.resolve({ id }) })

let server: Server | undefined
async function serve(listener: RequestListener): Promise<string> {
  server = createServer(listener)
  await new Promise<void>((resolve) => server!.listen(0, resolve))
  return `http://localhost:${(server.address() as AddressInfo).port}/mcp`
}

/** The smallest MCP server: two pages with one tool each. */
const mcpServer: RequestListener = async (req, res) => {
  let body = ""
  for await (const chunk of req) body += chunk
  const { id, method, params } = JSON.parse(body || "{}")
  if (id === undefined) return void res.writeHead(req.method === "POST" ? 202 : 405).end()

  const tool = { inputSchema: { type: "object" } }
  const results: Record<string, unknown> = {
    initialize: {
      protocolVersion: params.protocolVersion,
      capabilities: { tools: {} },
      serverInfo: { name: "test", version: "1" },
    },
    "tools/list": params?.cursor
      ? { tools: [{ ...tool, name: "write" }] }
      : { tools: [{ ...tool, name: "read" }], nextCursor: "2" },
  }
  res.setHeader("content-type", "application/json")
  res.end(JSON.stringify({ jsonrpc: "2.0", id, result: results[method] }))
}

beforeEach(() => signedInTo("ws-alice"))
afterEach(() => {
  vi.unstubAllEnvs()
  server?.close()
  server = undefined
})

describe("api/mcp/servers", () => {
  it("answers 401 without a session", async () => {
    workspaceMock.mockResolvedValue(null)
    expect((await GET()).status).toBe(401)
    expect((await add({ name: "x", url: "https://example.com" })).status).toBe(401)
    expect((await remove("x")).status).toBe(401)
  })

  it("reads the tools of a real server, and shows it to one workspace only", async () => {
    const res = await add({ name: "Files", url: await serve(mcpServer) })
    expect(res.status).toBe(201)
    const added = await res.json()
    expect(added.tools.map((tool: { name: string }) => tool.name)).toEqual(["read", "write"])

    signedInTo("ws-bob")
    expect(await (await GET()).json()).toEqual([])
    expect((await remove(added.id)).status).toBe(404)

    signedInTo("ws-alice")
    expect(await (await GET()).json()).toHaveLength(1)
    expect((await remove(added.id)).status).toBe(200)
    expect(await (await GET()).json()).toEqual([])
  })

  it.each([
    ["an address that does not exist", "http://does-not-exist.invalid/mcp", /Could not reach/],
    ["text that is not an address", "npx some-server", /^Invalid url: .*"npx some-server"/],
    ["another protocol", "file:///etc/passwd", /^Invalid url: /],
  ])("rejects %s and saves nothing", async (_what, url, message) => {
    const res = await add({ name: "Broken", url })
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(message)
    expect(await (await GET()).json()).toEqual([])
  })

  it("does not repeat the page of a server that is not MCP", async () => {
    const url = await serve((_req, res) => void res.writeHead(404).end("internal page"))
    const res = await add({ name: "Web page", url })
    expect(await res.json()).toEqual({ error: `${url} answered with status 404` })
  })

  it.each([
    ["http://example.com/mcp", /Expected an https:/],
    ["https://127.0.0.1/mcp", /private network address/],
    ["https://localhost/mcp", /private network address/],
    ["https://169.254.169.254/latest", /private network address/],
    ["https://[::1]/mcp", /private network address/],
    ["https://[::ffff:10.0.0.1]/mcp", /private network address/],
  ])("refuses %s in production", async (url, message) => {
    vi.stubEnv("NODE_ENV", "production")
    const res = await add({ name: "Private", url })
    expect(res.status).toBe(400)
    expect((await res.json()).error).toMatch(message)
  })
})
