import { test, expect } from "@playwright/test"
import { openNewWorkflow } from "./open-workflow"

test("versions: save, restore, undo the restore, and delete", async ({ page }) => {
  await openNewWorkflow(page)
  const nodes = page.locator(".react-flow__node")
  const restoreButtons = page.getByRole("button", { name: /^Restore version/ })

  await page.getByRole("button", { name: "Version history" }).click()
  await expect(page.getByText("No versions yet")).toBeVisible()
  await page.getByRole("button", { name: "Save version" }).click()
  await expect(restoreButtons).toHaveCount(1)

  await page.getByRole("button", { name: /^Agent AI agent/ }).click()
  await expect(nodes).toHaveCount(1)
  await restoreButtons.click()
  await expect(nodes).toHaveCount(0)
  await expect(restoreButtons).toHaveCount(2)

  await page.getByRole("button", { name: "Undo" }).last().click()
  await expect(nodes).toHaveCount(1)

  await page
    .getByRole("button", { name: /^Delete version/ })
    .first()
    .click()
  const confirm = page.getByRole("alertdialog", { name: /^Delete version v\d+\?$/ })
  await confirm.getByRole("button", { name: "Cancel" }).click()
  await expect(restoreButtons).toHaveCount(2)
  await page
    .getByRole("button", { name: /^Delete version/ })
    .first()
    .click()
  await confirm.getByRole("button", { name: "Delete version" }).click()
  await expect(restoreButtons).toHaveCount(1)
})

test("a restore stops when it cannot save what it replaces", async ({ page }) => {
  await openNewWorkflow(page)
  await page.getByRole("button", { name: "Version history" }).click()
  await page.getByRole("button", { name: "Save version" }).click()
  await page.getByRole("button", { name: /^Agent AI agent/ }).click()
  await expect(page.locator(".react-flow__node")).toHaveCount(1)

  await page.route("**/versions", (route) => route.fulfill({ status: 500, json: {} }))
  await page.getByRole("button", { name: /^Restore version/ }).click()
  await expect(page.getByText("Could not save the version")).toBeVisible()
  await expect(page.locator(".react-flow__node")).toHaveCount(1)
})
