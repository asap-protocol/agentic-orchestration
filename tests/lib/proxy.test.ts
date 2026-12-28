import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"

const limitMock = vi.hoisted(() => vi.fn())
vi.mock("@upstash/redis", () => ({ Redis: class {} }))
vi.mock("@upstash/ratelimit", () => ({
  Ratelimit: class {
    static slidingWindow = () => null
    limit = limitMock
  },
}))

const APP = "https://app.example.com"
const ASAP = "https://asap.example.com"

beforeEach(() => {
  vi.stubEnv("NODE_ENV", "production")
  vi.stubEnv("NEXT_PUBLIC_APP_URL", APP)
  vi.stubEnv("NEXT_PUBLIC_ASAP_PROTOCOL_URL", ASAP)
  vi.stubEnv("UPSTASH_REDIS_REST_URL", "https://redis.example.com")
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "token")
  limitMock.mockReset().mockResolvedValue({ success: true })
})
afterEach(() => vi.unstubAllEnvs())

async function send(path: string, headers: Record<string, string> = {}, method = "GET") {
  // The module reads the address of Redis when it loads.
  vi.resetModules()
  const { proxy } = await import("@/proxy")
  return proxy(new NextRequest(`${APP}${path}`, { method, headers }))
}
const policyOf = (response: Response) => response.headers.get("Content-Security-Policy")

it("gives each page a policy with a nonce of its own", async () => {
  const policies = [policyOf(await send("/builder")), policyOf(await send("/builder"))]
  for (const policy of policies) {
    expect(policy).toMatch(/script-src 'self' 'nonce-[^']+'/)
    expect(policy).toContain("frame-ancestors 'none'")
    expect(policy).not.toContain("unsafe-eval")
  }
  expect(policies[0]).not.toBe(policies[1])
})

it.each([
  ["the app", APP, APP],
  ["the ASAP site", ASAP, ASAP],
  ["a request without an origin", undefined, APP],
])("lets %s use the API", async (_, origin, allowed) => {
  const response = await send("/api/workflows", origin ? { origin } : {})
  expect(response.status).toBe(200)
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(allowed)
  expect(response.headers.get("Vary")).toBe("Origin")
})

it.each(["https://evil.example", "null", "javascript:alert(1)", "http://localhost:5173"])(
  "refuses the origin %s in production",
  async (origin) => {
    const response = await send("/api/workflows", { origin }, "POST")
    expect(response.status).toBe(403)
    expect(response.headers.get("Access-Control-Allow-Origin")).toBeNull()
    expect(policyOf(response)).toContain("default-src 'self'")
  },
)

it("lets localhost use the API in development", async () => {
  vi.stubEnv("NODE_ENV", "development")
  const origin = "http://localhost:5173"
  const response = await send("/api/workflows", { origin }, "POST")
  expect(response.headers.get("Access-Control-Allow-Origin")).toBe(origin)
})

it("answers the preflight of an allowed origin", async () => {
  const response = await send("/api/workflows", { origin: ASAP }, "OPTIONS")
  expect(response.status).toBe(200)
  expect(response.headers.get("Access-Control-Allow-Methods")).toContain("POST")
  expect(response.headers.get("Access-Control-Allow-Headers")).toContain("Authorization")
})

it("answers 429 with the limit when a client sends too many API requests", async () => {
  limitMock.mockResolvedValue({ success: false, limit: 20, remaining: 0, reset: 1700000000 })
  const response = await send("/api/workflows", { "x-forwarded-for": "203.0.113.7" })
  expect(limitMock).toHaveBeenCalledWith("203.0.113.7")
  expect(response.status).toBe(429)
  expect(response.headers.get("X-RateLimit-Limit")).toBe("20")
  expect(response.headers.get("X-RateLimit-Remaining")).toBe("0")
  expect(response.headers.get("X-RateLimit-Reset")).toBe("1700000000")
})

it("does not count pages for the limit", async () => {
  await send("/builder")
  expect(limitMock).not.toHaveBeenCalled()
})
