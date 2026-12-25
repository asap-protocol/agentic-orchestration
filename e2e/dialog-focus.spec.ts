import { test, expect } from "@playwright/test"
import { openNewWorkflow } from "./open-workflow"

test.describe("After Escape, the focus goes back", () => {
  test("to the button that opened the dialog", async ({ page }) => {
    await page.goto("/agents")
    const button = page.getByRole("button", { name: "New Agent" })
    await button.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("dialog")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(button).toBeFocused()
  })

  test("to the button of the menu, when an item of the menu opened the dialog", async ({
    page,
  }) => {
    const name = `E2E ${crypto.randomUUID()}`
    await page.request.post("/api/agents", {
      data: { name, model: "openai/gpt-4o", systemPrompt: "Help.", tools: [] },
    })
    await page.goto("/agents")
    const button = page.getByRole("button", { name: `Actions of ${name}` })
    for (const item of ["Edit", "Delete"]) {
      await button.focus()
      await page.keyboard.press("Enter")
      await page.getByRole("menuitem", { name: item }).focus()
      await page.keyboard.press("Enter")
      const dialog = page.getByRole("dialog").or(page.getByRole("alertdialog"))
      await expect(dialog).toBeVisible()
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
      await expect(button).toBeFocused()
    }
  })

  test("to the name of the workflow, when its list opened the dialog", async ({ page }) => {
    const { name } = await openNewWorkflow(page)
    const button = page.getByTestId("builder-toolbar").getByRole("button", { name })
    await button.focus()
    await page.keyboard.press("Enter")
    await page.keyboard.type("Rename")
    await page.keyboard.press("Enter")
    await expect(page.getByRole("dialog", { name: "Rename workflow" })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(button).toBeFocused()
  })

  test("to what had it before the command menu, when a command opened the dialog", async ({
    page,
  }) => {
    await openNewWorkflow(page)
    const button = page.getByRole("button", { name: "Commands" })
    await button.click()
    await page.keyboard.type("Show the shortcuts")
    await page.keyboard.press("Enter")
    await expect(page.getByRole("dialog", { name: "Command Palette" })).toHaveCount(0)
    await expect(page.getByRole("dialog", { name: /shortcuts/i })).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(button).toBeFocused()
  })
})

test("the first Tab of a page goes to the link over the menu", async ({ page }) => {
  await page.goto("/runs")
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
  await page.keyboard.press("Tab")
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("main")).toBeFocused()
})
