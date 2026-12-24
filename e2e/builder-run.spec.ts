import { test, expect, type Page } from "@playwright/test"
import { openNewWorkflow, runWorkflow } from "./open-workflow"

test.use({ viewport: { width: 1440, height: 900 } })

const openWriterWorkflow = (page: Page) =>
  openNewWorkflow(page, {
    nodes: (["start", "agent", "end", "mcp"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 300, y: 0 },
      data: { label: type === "agent" ? "Writer" : type },
    })),
    connections: [
      { id: "in", sourceId: "start", targetId: "agent" },
      { id: "out", sourceId: "agent", targetId: "end" },
    ],
  })
const nodeOf = (page: Page, id: string) => page.locator(`.react-flow__node[data-id="${id}"]`)

test("the canvas shows the step that works, and then the steps that are done", async ({ page }) => {
  await openWriterWorkflow(page)
  await runWorkflow(page, "Hello there")

  await expect(nodeOf(page, "agent")).toContainText("Running")
  await expect(nodeOf(page, "start").getByLabel("Done")).toBeVisible()
  await expect(page.locator(".animate-flow-dash")).toHaveCount(1)

  const panel = page.getByRole("region", { name: "Run" })
  await expect(panel.getByText("Completed", { exact: true })).toBeVisible()
  await expect(panel.getByText("Answer to: Hello there")).toBeVisible()
  await expect(nodeOf(page, "agent").getByLabel("Done")).toBeVisible()
  await expect(nodeOf(page, "end").getByLabel("Done")).toBeVisible()
  await expect(nodeOf(page, "mcp").getByLabel("Done")).toHaveCount(0)
  await expect(page.locator(".animate-flow-dash")).toHaveCount(0)

  await panel
    .getByRole("list", { name: "Steps" })
    .getByRole("button", { name: /Writer/ })
    .click()
  await expect(page.locator(".react-flow__node.selected")).toHaveAttribute("data-id", "agent")

  await page.keyboard.press("ControlOrMeta+Enter")
  await expect(nodeOf(page, "agent")).toContainText("Running")
  await expect(panel.getByText("Answer to: Hello there")).toBeVisible()

  await panel.getByRole("button", { name: "Close the run" }).click()
  await expect(nodeOf(page, "agent").getByLabel("Done")).toHaveCount(0)
})

test("a failed run says why, and opens the step that failed", async ({ page }) => {
  await openWriterWorkflow(page)
  await runWorkflow(page, "There is no model")

  const panel = page.getByRole("region", { name: "Run" })
  await expect(panel.getByText("The model is not available").first()).toBeVisible()
  await expect(nodeOf(page, "agent")).toContainText("Failed")
  await panel.getByRole("button", { name: "Open Writer" }).click()
  await expect(page.getByRole("heading", { name: "Writer", level: 2 })).toBeVisible()
})

test("⌘Enter asks for a message when there is none", async ({ page }) => {
  await openWriterWorkflow(page)
  await page.keyboard.press("ControlOrMeta+Enter")
  await expect(page.getByRole("textbox", { name: "Message" })).toBeFocused()
})

test("on a phone the user can look, run and read the result, but not edit", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openWriterWorkflow(page)
  await expect(page.getByText("Open on a larger screen to edit.")).toBeVisible()
  await expect(page.getByRole("button", { name: "Add node" })).toHaveCount(0)
  // The name of the workflow, and Run.
  await expect(page.getByTestId("builder-toolbar").getByRole("button")).toHaveCount(2)
  await nodeOf(page, "start").click()
  await page.keyboard.press("ControlOrMeta+a")
  await page.keyboard.press("Delete")
  await expect(page.locator(".react-flow__node.selected")).toHaveCount(0)

  await expect(nodeOf(page, "end")).not.toBeInViewport()
  await runWorkflow(page, "Hello there")
  await expect(page.getByText("Answer to: Hello there")).toBeVisible()

  // The canvas follows the step that works.
  const canvas = (await page.getByTestId("builder-canvas").boundingBox())!
  await expect
    .poll(async () => {
      const { x, y, width, height } = (await nodeOf(page, "end").boundingBox())!
      return (
        x >= canvas.x &&
        x + width <= canvas.x + canvas.width &&
        y >= canvas.y &&
        y + height <= canvas.y + canvas.height
      )
    })
    .toBe(true)
})

test("a node stays with the pointer when the run sends an update", async ({ page }) => {
  await openWriterWorkflow(page)
  await runWorkflow(page, "Hello there")
  await expect(page.getByText("Answer to: Hello there")).toBeVisible()

  const mcp = nodeOf(page, "mcp")
  const { x, y } = (await mcp.boundingBox())!
  await page.mouse.move(x + 60, y + 8)
  await page.mouse.down()
  await page.mouse.move(x + 60, y - 92, { steps: 5 })
  // Relative to another node, because the canvas can move during a run.
  const heightAboveStart = async () =>
    (await nodeOf(page, "start").boundingBox())!.y - (await mcp.boundingBox())!.y
  expect(await heightAboveStart()).toBeGreaterThan(50)

  await page.keyboard.press("ControlOrMeta+Enter")
  await expect(nodeOf(page, "agent")).toContainText("Running")
  expect(await heightAboveStart()).toBeGreaterThan(50)
  await page.mouse.up()
})

test("a selected connection loses its Delete button when the window gets narrow", async ({
  page,
}) => {
  await openWriterWorkflow(page)
  const start = (await nodeOf(page, "start").boundingBox())!
  await page.mouse.click(start.x + start.width + 40, start.y + start.height / 2)
  const deleteConnection = page.getByRole("button", { name: "Delete connection" })
  await expect(deleteConnection).toBeVisible()
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByText("Open on a larger screen to edit.")).toBeVisible()
  await expect(deleteConnection).toBeHidden()
})
