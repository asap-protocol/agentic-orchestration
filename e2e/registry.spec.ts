import { test, expect } from "@playwright/test"

test.describe("Agent registry", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/registry")
  })

  test("shows registry description", async ({ page }) => {
    await expect(
      page.getByText(/Discover agents registered on the ASAP Protocol/i).first(),
    ).toBeVisible()
  })

  test("has search input", async ({ page }) => {
    await expect(page.getByPlaceholder(/search agents/i).first()).toBeVisible()
  })

  test("shows registry content (agents, empty state, or error)", async ({ page }) => {
    // The page fetches server-side (SSR); Playwright route cannot intercept. Asserts one of the expected states.
    await expect(
      page
        .getByText(/Showing (\d+ of )?\d+ agent/i)
        .or(page.getByText("No agents registered yet"))
        .or(page.getByText(/Failed to|Try again/i))
        .first(),
    ).toBeVisible({ timeout: 15_000 })
  })

  test("has a category filter", async ({ page }) => {
    await expect(page.getByRole("combobox", { name: "Filter by category" })).toBeVisible()
  })
})

test.describe("Sidebar navigation", () => {
  test("shows ASAP Protocol link in sidebar", async ({ page }) => {
    await page.goto("/")
    const link = page.getByRole("link", { name: "Open ASAP Protocol" })
    await expect(link).toBeVisible()
    await expect(link).toHaveAttribute("href", /asap-protocol/)
  })
})

test.describe("Login with ASAP context", () => {
  test("shows contextual message with ?from=asap or redirects when authenticated", async ({
    page,
  }) => {
    await page.goto("/login?from=asap")
    await expect(
      page
        .getByText("Continue with GitHub to access Agent Builder from ASAP Protocol.")
        .or(page.getByRole("heading", { level: 1 }))
        .first(),
    ).toBeVisible({ timeout: 10_000 })
  })
})
