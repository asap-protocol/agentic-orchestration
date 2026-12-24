import { test, expect } from "@playwright/test"

test.describe("Connectors", () => {
  test.beforeEach(async ({ page }) => {
    await page.route("**/api/connectors", async (route) => {
      const response = await route.fetch()
      const connectors: { id: string }[] = await response.json()
      const list = connectors.map((c) => (c.id === "anthropic" ? { ...c, connected: true } : c))
      await route.fulfill({ json: list })
    })
    await page.goto("/connectors")
    await expect(page.getByText("Showing 10 connectors")).toBeVisible()
  })

  test("the connected one comes first, and each one says how to connect", async ({ page }) => {
    const cards = page.locator('[data-slot="card"]')
    await expect(cards.first()).toContainText("Anthropic")
    await expect(cards.first()).toContainText("Connected")
    await expect(cards.filter({ hasText: "Google Drive" })).toContainText("Sign in with Google")
    await expect(cards.filter({ hasText: "OpenAI" })).toContainText("API key")
    await expect(page.getByText(/oauth2|api_key/)).toHaveCount(0)
    await expect(page.getByText("Workflows do not use these connections yet")).toBeVisible()
  })

  test("each connector has a logo file", async ({ page }) => {
    const logos = await page
      .locator('[data-slot="card"] span[style*="mask"]')
      .evaluateAll((spans) =>
        spans.map((span) => getComputedStyle(span).maskImage.match(/url\("(.+)"\)/)?.[1]),
      )
    expect(logos).toHaveLength(10)
    for (const url of new Set(logos)) {
      expect((await page.request.get(url!)).headers()["content-type"]).toBe("image/svg+xml")
    }
  })

  test("the search and the category filter the list", async ({ page }) => {
    await page.getByRole("combobox", { name: "Filter by category" }).click()
    await page.getByRole("option", { name: "Storage" }).click()
    await expect(page.getByText("Showing 2 connectors")).toBeVisible()
    await page.getByPlaceholder("Search connectors...").fill("nope")
    await expect(page.getByText("No connectors found")).toBeVisible()
  })

  test("Disconnect asks first, and says what the user loses", async ({ page }) => {
    await page.getByRole("button", { name: "Disconnect" }).click()
    const dialog = page.getByRole("alertdialog", { name: "Disconnect Anthropic?" })
    await expect(dialog).toContainText("This deletes the saved API key. No workflow uses it.")
    await dialog.getByRole("button", { name: "Cancel" }).click()
    await expect(dialog).toHaveCount(0)
  })
})
