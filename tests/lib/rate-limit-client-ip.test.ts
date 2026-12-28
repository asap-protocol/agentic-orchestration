import { afterEach, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"
import { getRateLimitClientId } from "@/lib/rate-limit-client-ip"

afterEach(() => vi.unstubAllEnvs())

const forwarded = "198.51.100.7, 10.0.0.2"

it.each([
  ["the header of the trusted proxy", "CF-Connecting-IP", { "cf-connecting-ip": "203.0.113.1" }],
  [
    "its first value that is not empty",
    "CF-Connecting-IP",
    { "cf-connecting-ip": " , 203.0.113.1, x" },
  ],
])("takes %s before x-forwarded-for", (_, pinned, headers) => {
  vi.stubEnv("RATE_LIMIT_CLIENT_IP_HEADER", pinned)
  const request = new NextRequest("https://app.example.com", {
    headers: { ...headers, "x-forwarded-for": forwarded },
  })
  expect(getRateLimitClientId(request)).toBe("203.0.113.1")
})

it.each([
  [
    "the first x-forwarded-for",
    "",
    { "x-forwarded-for": forwarded, "x-real-ip": "192.0.2.1" },
    "198.51.100.7",
  ],
  [
    "it also when the trusted header is not there",
    "CF-Connecting-IP",
    { "x-forwarded-for": forwarded },
    "198.51.100.7",
  ],
  [
    "it also when the name of the header is blank",
    "  ",
    { "x-forwarded-for": forwarded },
    "198.51.100.7",
  ],
  ["then x-real-ip", "", { "x-real-ip": "192.0.2.1" }, "192.0.2.1"],
  ["then one id for all the others", "", {}, "anonymous"],
])("takes %s", (_, pinned, headers: Record<string, string>, id) => {
  vi.stubEnv("RATE_LIMIT_CLIENT_IP_HEADER", pinned)
  expect(getRateLimitClientId(new NextRequest("https://app.example.com", { headers }))).toBe(id)
})
