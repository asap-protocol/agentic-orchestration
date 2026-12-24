import { test, expect } from "@playwright/test"
import { openNewWorkflow } from "./open-workflow"

test.use({ viewport: { width: 1440, height: 900 } })

const content = {
  // Not in the order of the flow.
  nodes: (["end", "agent", "start"] as const).map((type, i) => ({
    id: type,
    type,
    position: { x: (2 - i) * 300, y: 0 },
    data: { label: type },
  })),
  connections: [
    { id: "c1", sourceId: "start", targetId: "agent" },
    { id: "c2", sourceId: "agent", targetId: "end" },
  ],
}

test("a drag moves the canvas, and a drag with Shift selects an area", async ({ page }) => {
  await openNewWorkflow(page, content)
  const start = page.locator('.react-flow__node[data-id="start"]')
  await expect(start).toBeVisible()
  const { x, y } = (await start.boundingBox())!
  const selected = page.locator(".react-flow__node.selected")
  const drag = async (from: [number, number], to: [number, number]) => {
    await page.mouse.move(...from)
    await page.mouse.down()
    await page.mouse.move(...to, { steps: 5 })
    await page.mouse.up()
  }

  await drag([x, y + 200], [x + 100, y + 250])
  const after = (await start.boundingBox())!
  expect(after.x - x).toBeCloseTo(100, -1)
  expect(after.y - y).toBeCloseTo(50, -1)
  await expect(selected).toHaveCount(0)

  await page.keyboard.down("Shift")
  await drag([after.x - 30, after.y - 60], [after.x + 600, after.y + 100])
  await page.keyboard.up("Shift")
  await expect(selected).toHaveCount(2)

  await page.keyboard.press("Escape")
  await expect(selected).toHaveCount(0)
})

test("Tab goes through the nodes in the order of the flow", async ({ page }) => {
  await openNewWorkflow(page, content)
  const focusedId = () => page.evaluate(() => (document.activeElement as HTMLElement).dataset.id)
  await page.locator('.react-flow__node[data-id="start"]').focus()
  const ids = [await focusedId()]
  for (let i = 0; i < 2; i++) {
    await page.keyboard.press("Tab")
    ids.push(await focusedId())
  }
  expect(ids).toEqual(["start", "agent", "end"])

  await page.keyboard.press("Enter")
  await expect(page.locator('.react-flow__node[data-id="end"]')).toHaveClass(/selected/)
})

test("? shows the shortcuts", async ({ page }) => {
  await openNewWorkflow(page, content)
  await page.keyboard.press("?")
  const dialog = page.getByRole("dialog", { name: "Shortcuts" })
  await expect(dialog.getByText("Run the workflow")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
})
