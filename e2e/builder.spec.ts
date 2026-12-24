import { test, expect } from "@playwright/test"

test("/builder opens a workflow on the canvas", async ({ page }) => {
  await page.goto("/builder")
  await expect(page.getByTestId("builder-toolbar")).toBeVisible({ timeout: 25_000 })
  await expect(page.locator(".react-flow")).toBeVisible()
  await expect(page.getByRole("button", { name: "Add node" })).toBeVisible()
})
