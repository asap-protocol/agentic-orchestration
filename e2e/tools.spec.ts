import { test, expect } from "@playwright/test"

test.describe("Tools library", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/tools")
  })

  test("says which tools are simulated", async ({ page }) => {
    const cards = page.locator('[data-slot="card"]')
    await expect(cards.filter({ hasText: "web_search" })).toContainText("Simulated")
    await expect(cards.filter({ hasText: "calculate" })).not.toContainText("Simulated")
  })

  test("has search input", async ({ page }) => {
    await expect(page.getByPlaceholder(/Search tools/i)).toBeVisible({ timeout: 8_000 })
  })

  test("keeps the search and the category in the URL", async ({ page }) => {
    await page.getByRole("combobox", { name: "Filter by category" }).click()
    await page.getByRole("option", { name: "Web" }).click()
    await expect(page).toHaveURL("/tools?category=web")
    await page.getByPlaceholder("Search tools...").fill("no such tool")
    await expect(page.getByText("No tools found")).toBeVisible()

    await page.reload()
    await expect(page.getByPlaceholder("Search tools...")).toHaveValue("no such tool")
    await expect(page.getByText("Showing 0 tools")).toBeVisible()

    await page.getByRole("link", { name: "Tools", exact: true }).click()
    await expect(page).toHaveURL("/tools")
    await expect(page.getByPlaceholder("Search tools...")).toHaveValue("")
    await expect(page.getByText("No tools found")).toHaveCount(0)
  })

  test("shows tools list or loading state", async ({ page }) => {
    const content = page
      .getByText(/Loading tools/i)
      .or(page.locator('[data-slot="card"]').first())
      .or(page.getByText(/No tools/i))
    await expect(content).toBeVisible({ timeout: 10_000 })
  })
})
