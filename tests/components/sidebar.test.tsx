// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { Sidebar } from "@/components/sidebar"

const pathname = vi.hoisted(() => vi.fn(() => "/"))
vi.mock("next/navigation", () => ({ usePathname: pathname }))

vi.mock("next-auth/react", () => ({
  useSession: () => ({ data: null, status: "unauthenticated" }),
}))

vi.mock("@/auth", () => ({
  auth: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock("@/lib/auth/actions", () => ({
  signOut: vi.fn(),
}))

vi.mock("@/lib/env", () => ({
  env: {
    NEXT_PUBLIC_ASAP_PROTOCOL_URL: "https://asap-protocol.vercel.app",
  },
}))

describe("Sidebar", () => {
  it.each([
    ["/", "Home"],
    ["/runs/123", "Runs"],
    ["/registry", "Agent registry"],
    ["/settings", "Settings"],
  ])("marks only one link as the page that is open: %s is %s", (path, name) => {
    pathname.mockReturnValue(path)
    render(<Sidebar />)
    const current = screen.getAllByRole("link", { current: "page" })
    expect(current.map((link) => link.textContent)).toEqual([name])
  })

  it("has ASAP Protocol external link", () => {
    render(<Sidebar />)
    const link = screen.getByRole("link", { name: "Open ASAP Protocol" })
    expect(link).toBeInTheDocument()
    expect(link).toHaveAttribute("href")
    expect(link.getAttribute("href")).toContain("asap-protocol")
  })

  it("has clickable footer 'Powered by ASAP protocol.'", () => {
    render(<Sidebar />)
    const footerLink = screen.getByText("Powered by ASAP protocol.")
    expect(footerLink.tagName.toLowerCase()).toBe("a")
    expect(footerLink).toHaveAttribute("href")
  })
})
