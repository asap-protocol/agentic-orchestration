import { test, expect } from "@playwright/test"
import { addNode, openNewWorkflow } from "./open-workflow"

test.use({ viewport: { width: 1440, height: 900 } })

test("the canvas gets the space that the panels do not use", async ({ page }) => {
  await openNewWorkflow(page)
  const canvas = page.getByTestId("builder-canvas")
  const properties = page.getByRole("button", { name: "Close properties" })
  const canvasWidth = async () => (await canvas.boundingBox())!.width

  expect(await canvasWidth()).toBeGreaterThanOrEqual(1100)
  await expect(properties).toBeHidden()

  const before = await canvasWidth()
  await addNode(page, "Agent")
  await expect(properties).toBeVisible()
  expect(await canvasWidth()).toBe(before)

  await properties.click()
  await expect(properties).toBeHidden()
  await expect(page.locator(".react-flow__node.selected")).toHaveCount(0)
})
