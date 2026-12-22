import { createHmac } from "node:crypto"
import { afterEach, describe, expect, it, vi } from "vitest"
import { signSupabaseUserToken } from "@/lib/supabase/user-token"

afterEach(() => vi.unstubAllEnvs())

describe("signSupabaseUserToken", () => {
  it("signs a short token for the authenticated role of one user", () => {
    vi.stubEnv("SUPABASE_JWT_SECRET", "test-secret")
    const [header, payload, signature] = signSupabaseUserToken("user-1").split(".")

    expect(signature).toBe(
      createHmac("sha256", "test-secret").update(`${header}.${payload}`).digest("base64url"),
    )
    const claims = JSON.parse(Buffer.from(payload!, "base64url").toString())
    expect(claims).toMatchObject({ sub: "user-1", role: "authenticated", aud: "authenticated" })
    expect(claims.exp - claims.iat).toBe(300)
  })

  it("names the missing variable", () => {
    vi.stubEnv("SUPABASE_JWT_SECRET", "")
    expect(() => signSupabaseUserToken("user-1")).toThrow(/SUPABASE_JWT_SECRET is not set/)
  })
})
