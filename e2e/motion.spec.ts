import { test, expect } from "@playwright/test"
import { chain, nodeOf, openNewWorkflow } from "./open-workflow"

const writerWorkflow = {
  ...chain("start", "agent", "end"),
  connections: [
    { id: "in", sourceId: "start", targetId: "agent" },
    { id: "out", sourceId: "agent", targetId: "end" },
  ],
}

test("a step that the user deletes comes back with the Undo of the message", async ({ page }) => {
  await openNewWorkflow(page, writerWorkflow)
  await nodeOf(page, "agent").click()
  await page.keyboard.press("Delete")
  const message = page.getByRole("listitem").filter({ hasText: 'Deleted "Writer"' })
  await expect(nodeOf(page, "agent")).toHaveCount(0)
  await message.getByRole("button", { name: "Undo" }).click()
  await expect(nodeOf(page, "agent")).toBeVisible()
  await expect(page.locator(".react-flow__edge")).toHaveCount(2)
  await expect(message).toHaveCount(0)
})

test("the message with Undo goes away when the user types in another step", async ({ page }) => {
  await openNewWorkflow(page, writerWorkflow)
  await nodeOf(page, "agent").click()
  await page.keyboard.press("Delete")
  const message = page.getByRole("listitem").filter({ hasText: 'Deleted "Writer"' })
  await expect(message).toBeVisible()
  // Its Undo would write the workflow without the new text.
  await page.route("**/nodes/end", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000))
    await route.continue()
  })
  await nodeOf(page, "end").click()
  await page.getByLabel("Label").pressSequentially("ed")
  await expect(message).toHaveCount(0, { timeout: 1500 })
})
