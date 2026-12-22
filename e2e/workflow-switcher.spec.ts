import { test, expect } from "@playwright/test"
import { openNewWorkflow } from "./open-workflow"

test.describe("Workflow in the address", () => {
  test("a template opens the workflow that it creates", async ({ page }) => {
    await openNewWorkflow(page)
    await page.goto("/templates")
    await page
      .getByRole("button", { name: /use template/i })
      .first()
      .click()

    await expect(page).toHaveURL(/\/builder\?workflow=/)
    const id = new URL(page.url()).searchParams.get("workflow")
    const { name } = await (await page.request.get(`/api/workflows/${id}`)).json()
    await expect(page.getByTestId("builder-toolbar").getByRole("heading")).toHaveText(name)
  })

  test("an unknown workflow says so, and leads back to the builder", async ({ page }) => {
    await page.goto("/builder?workflow=8a6e0804-2bd0-4672-b79d-d97027f9071a")

    await expect(page.getByText("This workflow does not exist")).toBeVisible({ timeout: 25_000 })
    await page.getByRole("link", { name: "Open the builder" }).click()
    await expect(page.getByTestId("builder-toolbar")).toBeVisible()
    await expect(page).toHaveURL(/\/builder\?workflow=/)
  })

  test("the menu switches, renames, duplicates and deletes", async ({ page }) => {
    const other = await openNewWorkflow(page)
    const { name } = await openNewWorkflow(page)
    const heading = page.getByTestId("builder-toolbar").getByRole("heading")
    const choose = async (item: string) => {
      await heading.getByRole("button").click()
      await page.getByRole("option", { name: item }).click()
    }

    await choose(other.name)
    await expect(heading).toHaveText(other.name)
    await page.goBack()
    await expect(heading).toHaveText(name)

    await choose("Rename")
    await page.getByRole("textbox", { name: "Name" }).fill(`${name} v2`)
    await page.getByRole("button", { name: "Rename" }).click()
    await expect(heading).toHaveText(`${name} v2`)

    await choose("Duplicate")
    await expect(heading).toHaveText(`${name} v2 (copy)`)

    await choose("Delete")
    const confirm = page.getByRole("alertdialog", { name: `Delete ${name} v2 (copy)?` })
    await confirm.getByRole("button", { name: "Delete workflow" }).click()
    await expect(heading).not.toHaveText(`${name} v2 (copy)`)
    await heading.getByRole("button").click()
    await expect(page.getByRole("option", { name: `${name} v2` })).toHaveCount(1)
  })
})
