import { existsSync } from "node:fs"
import { test, expect } from "@playwright/test"

test.describe("Login page", () => {
  test("login page loads and shows login UI or authenticated redirect", async ({ page }) => {
    await page.goto("/login", { waitUntil: "domcontentloaded" })
    await expect(
      page
        .getByRole("button", { name: /Sign in with GitHub|Signing in/i })
        .or(page.getByText(/Sign In/i))
        .or(page.getByRole("heading", { level: 1 }))
        .first(),
    ).toBeVisible({ timeout: 10_000 })
  })
})

test.describe("Signup page", () => {
  test("signup page loads and shows sign-up UI or authenticated redirect", async ({ page }) => {
    await page.goto("/signup")
    await expect(
      page
        .getByText(/Create account/i)
        .or(page.getByRole("button", { name: /Sign up with GitHub/i }))
        .or(page.getByRole("heading", { level: 1 }))
        .first(),
    ).toBeVisible({ timeout: 10_000 })
  })
})

test("the setup page names each missing variable, and its links have a file", async ({ page }) => {
  await page.route("**/api/setup/check-env", (route) =>
    route.fulfill({ json: { missing: ["SUPABASE_JWT_SECRET"] } }),
  )
  await page.route("**/api/setup/test-connection", (route) =>
    route.fulfill({
      json: {
        success: false,
        message: "1 table(s) missing",
        details: { tablesFound: ["agents"], tablesMissing: ["mcp_servers"] },
      },
    }),
  )
  await page.goto("/setup")
  const row = (name: string) => page.getByRole("listitem").filter({ hasText: name }).last()
  await expect(row("SUPABASE_JWT_SECRET")).toContainText("Missing")
  await expect(row("NEXT_PUBLIC_SUPABASE_URL")).toContainText("Set")

  for (const link of await page.getByRole("link", { name: /^scripts\// }).all()) {
    expect(existsSync((await link.textContent())!)).toBe(true)
  }

  await page.getByRole("button", { name: "Test the connection" }).click()
  await expect(page.getByText("Missing: mcp_servers. Run the files of step 2.")).toBeVisible()
})
