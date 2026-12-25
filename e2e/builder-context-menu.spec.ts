import { test, expect } from "@playwright/test"
import { addNode, openNewWorkflow } from "./open-workflow"

test.describe("Builder Context Menu", () => {
  test.beforeEach(async ({ page }) => {
    await openNewWorkflow(page)
  })

  test("should show pane context menu on right-click", async ({ page }) => {
    const canvas = page.locator(".react-flow__pane")
    const box = await canvas.boundingBox()
    if (!box) throw new Error("Canvas not found")

    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: "right" })

    const pasteItem = page.getByRole("menuitem", { name: /Paste/i })
    await expect(pasteItem).toBeVisible({ timeout: 5000 })
    await expect(page.getByRole("menuitem", { name: /Auto Layout/i })).toBeVisible()
    await expect(page.getByRole("menuitem", { name: /Add Frame/i })).toBeVisible()

    await page.mouse.click(10, 10)
    await expect(pasteItem).not.toBeVisible()
  })

  test("should show node context menu on right-click", async ({ page }) => {
    const node = page.locator(".react-flow__node").first()
    await addNode(page, "Agent")
    await expect(node).toBeVisible()

    const nodeBox = await node.boundingBox()
    if (!nodeBox) throw new Error("Node found but no bounding box")

    await page.mouse.click(nodeBox.x + nodeBox.width / 2, nodeBox.y + nodeBox.height / 2, {
      button: "right",
    })

    await expect(page.getByRole("menuitem", { name: /Duplicate/i })).toBeVisible({ timeout: 5000 })
    await expect(page.getByRole("menuitem", { name: /Copy/i })).toBeVisible()
    await expect(page.getByRole("menuitem", { name: /Delete/i })).toBeVisible()
  })

  test("should have no console errors when opening context menus", async ({ page }) => {
    const errors: string[] = []
    // The scripts of Vercel exist only on Vercel, and a slow server sends their 404 late.
    const knownErrors = ["Content Security Policy", "Connection closed", "/_vercel/"]
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        const text = `${msg.text()} ${msg.location().url}`
        if (!knownErrors.some((k) => text.includes(k))) {
          errors.push(text)
        }
      }
    })
    page.on("pageerror", (error) => {
      if (!knownErrors.some((k) => error.message.includes(k))) {
        errors.push(error.message)
      }
    })

    await addNode(page, "Agent")
    await page.locator(".react-flow__node").first().click({ button: "right" })
    await page.keyboard.press("Escape")
    await page.locator(".react-flow__pane").click({ button: "right", position: { x: 80, y: 80 } })
    await expect(page.getByRole("menuitem", { name: /Paste/i })).toBeVisible()

    expect(errors).toEqual([])
  })
})
