/** @vitest-environment jsdom */
import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { SettingsPanel } from "./settings-panel"

vi.mock("next-themes", () => ({
  useTheme: () => ({
    theme: undefined,
    setTheme: vi.fn(),
    resolvedTheme: undefined,
    themes: ["light", "dark", "system"],
  }),
}))

describe("SettingsPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe("theme selector (Appearance)", () => {
    it("renders the Settings heading and the theme", () => {
      render(<SettingsPanel />)
      expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument()
      expect(screen.getByRole("combobox", { name: "Theme" })).toBeInTheDocument()
    })
  })

  describe("theme hydration guard", () => {
    it("renders without crashing when theme is undefined (SSR/mounted guard)", () => {
      expect(() => render(<SettingsPanel />)).not.toThrow()
      expect(screen.getByRole("combobox", { name: "Theme" })).toBeInTheDocument()
    })
  })

  describe("accent color", () => {
    beforeEach(() => {
      localStorage.clear()
      delete document.documentElement.dataset.accent
    })

    it("applies and stores the chosen color, and shows it as pressed", async () => {
      render(<SettingsPanel />)
      await userEvent.click(screen.getByRole("button", { name: "Violet" }))

      expect(document.documentElement.dataset.accent).toBe("violet")
      expect(localStorage.getItem("app-accent-color")).toBe("violet")
      expect(screen.getByRole("button", { name: "Violet", pressed: true })).toBeInTheDocument()
    })

    it("removes the stored color when the default is chosen", async () => {
      localStorage.setItem("app-accent-color", "blue")
      document.documentElement.dataset.accent = "blue"
      render(<SettingsPanel />)
      expect(screen.getByRole("button", { name: "Blue", pressed: true })).toBeInTheDocument()

      await userEvent.click(screen.getByRole("button", { name: "Indigo (default)" }))
      expect(document.documentElement.dataset.accent).toBeUndefined()
      expect(localStorage.getItem("app-accent-color")).toBeNull()
    })

    it("shows the default for a color that an old version stored", () => {
      document.documentElement.dataset.accent = "oklch(0.756 0.178 66.29)"
      render(<SettingsPanel />)
      expect(
        screen.getByRole("button", { name: "Indigo (default)", pressed: true }),
      ).toBeInTheDocument()
    })
  })
})
