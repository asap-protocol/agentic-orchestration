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

test("a node goes from the list to the place where the user drops it", async ({ page }) => {
  await openNewWorkflow(page)
  await page.getByRole("button", { name: "Add node" }).click()
  await page
    .getByRole("option", { name: "Condition" })
    .dragTo(page.getByTestId("builder-canvas"), { targetPosition: { x: 500, y: 600 } })

  const node = page.locator(".react-flow__node-condition")
  await expect(node).toBeVisible()
  const canvas = (await page.getByTestId("builder-canvas").boundingBox())!
  const { x, y } = (await node.boundingBox())!
  expect(Math.abs(x - canvas.x - 500)).toBeLessThan(40)
  expect(Math.abs(y - canvas.y - 600)).toBeLessThan(40)
  await expect(page.getByRole("option", { name: "Condition" })).toBeHidden()
})

test("a template opens with each node visible and readable", async ({ page }) => {
  await page.goto("/templates")
  await page
    .getByRole("button", { name: /Use Template/i })
    .first()
    .click()
  await expect(page.getByTestId("builder-toolbar")).toBeVisible({ timeout: 25_000 })
  await expect(page.locator(".react-flow__node").first()).toBeVisible()
  for (const node of await page.locator(".react-flow__node").all()) {
    await expect(node).toBeInViewport({ ratio: 0.99 })
  }
  const zoom = Number.parseInt(await page.getByText(/^\d+%$/).innerText())
  expect(zoom).toBeGreaterThanOrEqual(75)
})

test("the properties do not cover the selected node", async ({ page }) => {
  await openNewWorkflow(page, {
    nodes: (["start", "mcp", "end", "agent"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 300, y: 0 },
      data: { label: type },
    })),
  })
  await page.locator('.react-flow__node[data-id="agent"]').click()
  const panel = page.getByRole("button", { name: "Close properties" }).locator("../..")
  await panel.evaluate((element) =>
    Promise.all(element.getAnimations().map((animation) => animation.finished)),
  )
  // This button is at the right edge of the node. The browser finds it when nothing covers it.
  await expect
    .poll(() =>
      page.getByRole("button", { name: "Add the next node" }).evaluate((button) => {
        const { x, y, width, height } = button.getBoundingClientRect()
        return button.contains(document.elementFromPoint(x + width / 2, y + height / 2))
      }),
    )
    .toBe(true)
})
