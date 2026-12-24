import { test, expect } from "@playwright/test"

test.describe("Templates", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/templates")
  })

  test("a card shows the picture of the workflow, and no invented numbers", async ({ page }) => {
    await expect(page.getByText("Showing 5 templates")).toBeVisible()
    const cards = page.getByRole("main").getByRole("listitem")
    await expect(cards).toHaveCount(5)
    await expect(cards.first().getByRole("img", { name: /^Steps: Customer Inquiry/ })).toBeVisible()
    await expect(page.getByText(/\d+ uses/)).toHaveCount(0)
  })

  test("the search keeps only the templates that match", async ({ page }) => {
    await page.getByPlaceholder("Search templates...").fill("customer")
    await expect(page.getByText("Showing 1 template")).toBeVisible()
    await expect(page.getByRole("heading", { name: "Customer Support Routing" })).toBeVisible()
  })

  test("Use template shows that it works, then opens the new workflow", async ({ page }) => {
    let answer = () => {}
    const isReleased = new Promise<void>((resolve) => (answer = resolve))
    await page.route("**/api/templates/*", async (route) => {
      await isReleased
      await route.continue()
    })
    const card = page.getByRole("listitem").filter({ hasText: "Customer Support Routing" })
    await card.getByRole("button", { name: "Use template" }).click()
    await expect(card.getByRole("button", { name: "Creating..." })).toBeDisabled()
    answer()

    await expect(page).toHaveURL(/\/builder\?workflow=/, { timeout: 25_000 })
    await expect(page.locator(".react-flow__node")).toHaveCount(7, { timeout: 25_000 })
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Customer Support Routing")
  })
})
