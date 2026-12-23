import { describe, expect, it } from "vitest"
import { authMountTransition } from "@/lib/auth-styles"

describe("auth-styles", () => {
  it("authMountTransition has spring config", () => {
    expect(authMountTransition.type).toBe("spring")
    expect(authMountTransition.stiffness).toBe(150)
    expect(authMountTransition.damping).toBe(25)
  })
})
