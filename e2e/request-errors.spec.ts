import { test, expect } from "@playwright/test"
import { addNode, openNewWorkflow } from "./open-workflow"

const REASON = "The database is down"

test.describe("When every request fails", () => {
  for (const path of [
    "/agents",
    "/builder",
    "/templates",
    "/connectors",
    "/mcp",
    "/runs",
    "/tools",
  ]) {
    test(`${path} says why, and offers to try again`, async ({ page }) => {
      const crashes: string[] = []
      page.on("pageerror", (error) => crashes.push(error.message))
      await page.route("**/api/**", (route) =>
        route.request().url().includes("/api/auth/")
          ? route.fallback()
          : route.fulfill({ status: 500, json: { error: REASON } }),
      )
      await page.goto(path)

      await expect(page.getByText(REASON).first()).toBeVisible({ timeout: 25_000 })
      expect(crashes).toEqual([])

      await page.unroute("**/api/**")
      await page.getByRole("button", { name: "Try again" }).first().click()
      await expect(page.getByText(REASON)).toHaveCount(0)
    })
  }

  test("an action in the builder says what failed", async ({ page }) => {
    await openNewWorkflow(page)
    await page.route("**/nodes", (route) => route.fulfill({ status: 500, json: { error: REASON } }))
    await addNode(page, "Agent")

    await expect(page.getByText("Could not add the node")).toBeVisible()
    await expect(page.getByText(REASON)).toBeVisible()
  })
})
