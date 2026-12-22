import { test, expect } from "@playwright/test"
import { openNewWorkflow } from "./open-workflow"

const twoAgents = {
  nodes: ["First", "Second"].map((label, i) => ({
    id: label,
    type: "agent" as const,
    position: { x: i * 400, y: 0 },
    data: { label },
  })),
}

test.describe("Edits in the builder", () => {
  test("keep the text when the user clicks another node at once", async ({ page }) => {
    await openNewWorkflow(page, twoAgents)
    const node = (id: string) => page.locator(`.react-flow__node[data-id="${id}"]`)

    await node("First").click()
    await page.getByLabel("Label").fill("Renamed")
    await node("Second").click()
    await expect(page.getByLabel("Label")).toHaveValue("Second")
    await expect(page.getByTestId("builder-toolbar").getByRole("status")).toHaveText("Saved")

    await page.reload()
    await expect(node("First")).toContainText("Renamed")
  })

  test("undo takes back the text, and the node stays selected", async ({ page }) => {
    await openNewWorkflow(page, twoAgents)
    await page.locator('.react-flow__node[data-id="First"]').click()
    await page.getByLabel("Label").fill("Renamed")
    await page.getByRole("button", { name: "Undo" }).click()

    await expect(page.getByLabel("Label")).toHaveValue("First")
    await page.getByRole("button", { name: "Redo" }).click()
    await expect(page.getByLabel("Label")).toHaveValue("Renamed")
  })

  test("say that a save failed, and keep the text to try again", async ({ page }) => {
    await openNewWorkflow(page, twoAgents)
    const status = page.getByTestId("builder-toolbar").getByRole("status")
    await page.route("**/nodes/First", (route) => route.fulfill({ status: 500, json: {} }))

    await page.locator('.react-flow__node[data-id="First"]').click()
    await page.getByLabel("Label").fill("Renamed")
    await expect(status).toContainText("Not saved")
    await expect(page.getByLabel("Label")).toHaveValue("Renamed")

    await page.unroute("**/nodes/First")
    await status.getByRole("button", { name: "Try again" }).click()
    await expect(status).toHaveText("Saved")
  })

  test("a new node is selected, ready to edit", async ({ page }) => {
    await openNewWorkflow(page)
    await page.getByRole("button", { name: /^Agent AI agent/ }).click()
    await expect(page.getByLabel("Label")).toHaveValue("New Agent")

    await page.locator(".react-flow__node").click()
    await page.keyboard.press("ControlOrMeta+d")
    await expect(page.locator(".react-flow__node")).toHaveCount(2)
    await expect(page.locator(".react-flow__node.selected")).toHaveCount(1)
  })
})

test("shortcuts: copy takes selected text, and the commands open from a field", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await openNewWorkflow(page, twoAgents)
  await page.locator('.react-flow__node[data-id="First"]').click()

  const title = page.getByRole("heading", { name: "First", level: 2 })
  await title.selectText()
  await page.keyboard.press("ControlOrMeta+c")
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("First")
  await expect(page.getByText("Node copied")).toHaveCount(0)

  await page.getByLabel("Label").press("ControlOrMeta+k")
  await expect(page.getByRole("dialog", { name: "Command Palette" })).toBeVisible()
})
