import { test, expect } from "@playwright/test"

test.describe("MCP servers", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/mcp")
  })

  test("shows the MCP servers heading and description", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "MCP servers", exact: true })).toBeVisible()
    await expect(page.getByText(/Model Context Protocol/i)).toBeVisible()
  })
})
