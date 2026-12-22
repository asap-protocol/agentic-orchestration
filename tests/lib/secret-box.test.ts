import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { decryptSecret, encryptSecret } from "@/lib/secret-box"

describe("secret box", () => {
  beforeEach(() => vi.stubEnv("AUTH_SECRET", "test-auth-secret"))
  afterEach(() => vi.unstubAllEnvs())

  it("gives the text back, and a different box each time", () => {
    const box = encryptSecret("sk-é-secret")
    expect(decryptSecret(box)).toBe("sk-é-secret")
    expect(encryptSecret("sk-é-secret")).not.toBe(box)
  })

  it("rejects a changed box and another AUTH_SECRET", () => {
    const box = encryptSecret("sk-secret")
    const changed = Buffer.from(box, "base64")
    changed[changed.length - 1]! ^= 1
    expect(() => decryptSecret(changed.toString("base64"))).toThrow()
    vi.stubEnv("AUTH_SECRET", "other-secret")
    expect(() => decryptSecret(box)).toThrow()
  })

  it("throws without AUTH_SECRET", () => {
    vi.stubEnv("AUTH_SECRET", "")
    expect(() => encryptSecret("sk-secret")).toThrow(/AUTH_SECRET is not set/)
  })
})
