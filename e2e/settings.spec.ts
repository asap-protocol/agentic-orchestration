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

  // If the policy blocks the theme script, a dark page shows in light first.
  test("the content security policy lets the theme script run", async ({ page }) => {
    const blocked: string[] = []
    page.on("console", (message) => {
      if (message.text().includes("Content Security Policy")) blocked.push(message.text())
    })
    await page.goto("/settings")
    await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible()
    expect(blocked).toEqual([])
  })

  test("the accent color stays after a reload", async ({ page }) => {
    await page.goto("/settings")
    const emerald = page.getByRole("button", { name: "Emerald" })
    const primary = () =>
      page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--primary"))
    const defaultPrimary = await primary()

    await emerald.click()
    const chosen = await primary()
    expect(chosen).not.toBe(defaultPrimary)

    await page.reload()
    await expect(emerald).toHaveAttribute("aria-pressed", "true")
    expect(await primary()).toBe(chosen)

    await page.getByRole("button", { name: "Indigo (default)" }).click()
    expect(await primary()).toBe(defaultPrimary)
  })
})
