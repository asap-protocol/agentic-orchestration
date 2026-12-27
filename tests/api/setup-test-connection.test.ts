import { createServer, type Server } from "node:http"
import type { AddressInfo } from "node:net"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { POST } from "@/app/api/setup/test-connection/route"

vi.mock("@/auth", () => ({ auth: async () => ({ user: { id: "alice" } }) }))

const testConnection = (body: unknown) =>
  POST(
    new NextRequest("http://localhost/api/setup/test-connection", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  )

let server: Server
let received: string[]
let address: string
beforeEach(async () => {
  received = []
  server = createServer((req, res) => {
    received.push(req.url!)
    res.setHeader("content-type", "application/json")
    if (req.url!.startsWith("/moved/")) res.writeHead(302, { location: "/other" })
    res.end("[]")
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  address = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")
})
afterEach(() => {
  vi.unstubAllEnvs()
  server.close()
})

describe("api/setup/test-connection", () => {
  it("finds the tables of the project in the form", async () => {
    const res = await testConnection({ url: address, key: "x" })
    expect(await res.json()).toMatchObject({ success: true, details: { tablesMissing: [] } })
    expect(received).toContain("/rest/v1/workflows?select=count&limit=0")
  })

  it("uses the values of the server when the form is empty", async () => {
    vi.stubEnv("NODE_ENV", "production")
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", address)
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "x")
    const res = await testConnection({ url: "", key: "" })
    expect(await res.json()).toMatchObject({ success: true })
  })

  it("asks only a public server in production", async () => {
    vi.stubEnv("NODE_ENV", "production")
    for (const url of [address, address.replace("http:", "https:")]) {
      const res = await testConnection({ url, key: "x" })
      expect(res.status).toBe(400)
      expect((await res.json()).message).toContain("127.0.0.1")
    }
    expect(received).toEqual([])
  })

  it("stays on the address in the form", async () => {
    const res = await testConnection({ url: `${address}/moved`, key: "x" })
    expect(await res.json()).toMatchObject({ success: false })
    expect(received).not.toContain("/other")
  })

  it("names an address that it cannot read", async () => {
    const res = await testConnection({ url: "xxxxx.supabase.co", key: "x" })
    expect(res.status).toBe(400)
    expect((await res.json()).message).toBe(
      "Expected https://xxxxx.supabase.co, got xxxxx.supabase.co",
    )
  })
})
