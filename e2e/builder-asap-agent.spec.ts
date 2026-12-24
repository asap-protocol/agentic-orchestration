import { test, expect } from "@playwright/test"

const urn = "urn:asap:agent:test:from-registry"

test("the builder says which registry agent the user came from", async ({ page }) => {
  await page.goto(`/builder?asapAgent=${encodeURIComponent(urn)}`)
  await expect(page).toHaveURL(/[?&]workflow=/)
  await expect(page.getByTestId("builder-toolbar")).toBeVisible({ timeout: 25_000 })
  await expect(page.getByText(urn)).toBeVisible()

  await page.getByRole("button", { name: "Close the registry agent message" }).click()
  await expect(page.getByText(urn)).toBeHidden()
  await expect(page).not.toHaveURL(/asapAgent/)
  await expect(page.getByTestId("builder-toolbar")).toBeVisible()
})

test("the builder does not show a text that is not an agent id", async ({ page }) => {
  await page.goto(`/builder?asapAgent=${encodeURIComponent("Your account is blocked")}`)
  await expect(page.getByTestId("builder-toolbar")).toBeVisible({ timeout: 25_000 })
  await expect(page.getByText("Your account is blocked")).toBeHidden()
})
