import { describe, it, expect, vi } from "vitest"
import type { NextAuthConfig } from "next-auth"
import { userIdFromGitHubAccount } from "@/lib/auth/user-id"

const { nextAuthMock } = vi.hoisted(() => ({
  nextAuthMock: vi.fn((_config: unknown) => ({
    handlers: {},
    auth: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  })),
}))
vi.mock("next-auth", () => ({ default: nextAuthMock }))
vi.mock("next-auth/providers/github", () => ({ default: () => ({ id: "github" }) }))

import "@/auth"

const { jwt } = (nextAuthMock.mock.calls[0]![0] as NextAuthConfig).callbacks!
type JwtArgs = Parameters<NonNullable<typeof jwt>>[0]

function signIn(randomId: string, providerAccountId: string) {
  return jwt!({
    token: { sub: randomId },
    user: { id: randomId, email: null },
    account: { providerAccountId, provider: "github", type: "oauth" },
    profile: { login: "octocat" },
  } as unknown as JwtArgs)
}

describe("userIdFromGitHubAccount", () => {
  it("is a valid UUID v5 and is different for each account", () => {
    const id = userIdFromGitHubAccount("583231")
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(userIdFromGitHubAccount("583231")).toBe(id)
    expect(userIdFromGitHubAccount("583232")).not.toBe(id)
  })
})

describe("auth jwt callback", () => {
  it("keeps the same user id across sign-ins, although Auth.js sends a random one", async () => {
    const first = await signIn("random-1", "583231")
    const second = await signIn("random-2", "583231")
    expect(first?.id).toBe(userIdFromGitHubAccount("583231"))
    expect(second?.id).toBe(first?.id)
  })

  it("ends sessions that were created with a random id", async () => {
    expect(await jwt!({ token: { id: "random-1" } } as unknown as JwtArgs)).toBeNull()
  })
})
