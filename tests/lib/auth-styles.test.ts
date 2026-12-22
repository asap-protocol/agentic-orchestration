import { describe, expect, it } from "vitest"
import { authCardClassName, authMountTransition } from "@/lib/auth-styles"

describe("auth-styles", () => {
  it("uses the colors of the theme, so the card shows in light and dark", () => {
    expect(authCardClassName).toContain("border-border")
    expect(authCardClassName).not.toMatch(/white|black/)
  })

  it("authMountTransition has spring config", () => {
    expect(authMountTransition.type).toBe("spring")
    expect(authMountTransition.stiffness).toBe(150)
    expect(authMountTransition.damping).toBe(25)
  })
})
