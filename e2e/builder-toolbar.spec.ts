import { test, expect } from "@playwright/test"
import { openNewWorkflow } from "./open-workflow"

for (const width of [768, 1024, 1280, 1440, 1920]) {
  test(`the toolbar shows Run and Save version at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await openNewWorkflow(page)
    const toolbar = page.getByTestId("builder-toolbar")

    for (const panel of [null, "Version history", "Run"]) {
      if (panel) await toolbar.getByRole("button", { name: panel }).click()
      for (const name of ["Undo", "Redo", "Version history", "Save version", "Run"]) {
        const button = toolbar.getByRole("button", { name })
        await expect(button).toBeInViewport({ ratio: 1 })
        if (await button.isDisabled()) continue
        // Nothing covers it: the browser finds the button at its own center.
        const isOnTop = await button.evaluate((element) => {
          const { x, y, width, height } = element.getBoundingClientRect()
          return element.contains(document.elementFromPoint(x + width / 2, y + height / 2))
        })
        expect(isOnTop, `${name} is on top with the panel ${panel}`).toBe(true)
      }
    }
  })
}
