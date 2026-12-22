import { test, expect } from "@playwright/test"

test.describe("Settings", () => {
  test("the user menu opens the page", async ({ page }) => {
    await page.goto("/")
    // The dev badge of Next.js covers this button, so open the menu with the keyboard.
    await page.getByRole("button", { name: /^Account of/ }).press("Enter")
    await page.getByRole("menuitem", { name: "Settings" }).click()
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible()
  })

  for (const theme of ["Light", "Dark"]) {
    test(`the ${theme} theme stays after a reload`, async ({ page }) => {
      await page.goto("/settings")
      await page.getByRole("combobox", { name: "Theme" }).click()
      await page.getByRole("option", { name: theme }).click()
      await expect(page.locator("html")).toHaveClass(new RegExp(theme.toLowerCase()))
      await page.reload()
      await expect(page.locator("html")).toHaveClass(new RegExp(theme.toLowerCase()))
    })
  }

  test("the accent color stays after a reload", async ({ page }) => {
    await page.goto("/settings")
    const primary = () =>
      page.evaluate(() => document.documentElement.style.getPropertyValue("--primary"))
    await page.getByRole("button", { name: "Accent color Emerald" }).click()
    const chosen = await primary()
    expect(chosen).toContain("oklch")
    await page.reload()
    expect(await primary()).toBe(chosen)
  })
})
