import { test, expect } from "@playwright/test"
import { NAV_PAGES } from "../src/components/nav-pages"
import { openNewWorkflow } from "./open-workflow"

test.describe("Navigation", () => {
  // Home gets its own page in the next change. Until then it shows the agents.
  for (const { href, name } of NAV_PAGES.filter(({ href }) => href !== "/")) {
    test(`${href} has the name "${name}" in the menu, in the heading and in the title`, async ({
      page,
    }) => {
      await page.goto(href)
      await expect(page).toHaveTitle(name === "Home" ? "Agent Builder" : `${name} · Agent Builder`)
      const link = page.getByRole("navigation", { name: "Main" }).or(page.locator("aside"))
      await expect(link.getByRole("link", { name, exact: true }).first()).toHaveAttribute(
        "aria-current",
        "page",
      )
      // The heading of the builder is the name of the workflow.
      if (href !== "/builder") {
        await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible()
      }
    })
  }

  test("the old address of the registry still works, with its filters", async ({ page }) => {
    await page.goto("/marketplace?q=worker")
    await expect(page).toHaveURL("/registry?q=worker")
  })

  test("a link in the menu opens its page", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("link", { name: "Connectors", exact: true }).click()
    await expect(page).toHaveURL("/connectors")
    await expect(page.getByRole("heading", { name: "Connectors" })).toBeVisible()
  })

  test("on a phone, the top bar has the name of the page and the menu", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/runs")
    await expect(page.getByText("Runs", { exact: true }).first()).toBeVisible()
    await page.getByRole("button", { name: "Open menu" }).click()
    await page.getByRole("dialog").getByRole("link", { name: "Tools" }).click()
    await expect(page).toHaveURL("/tools")
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })
})

test.describe("Command menu", () => {
  const search = "Go to a page, a workflow or an agent"

  test("opens a page with the keyboard", async ({ page }) => {
    await page.goto("/tools")
    await page.getByRole("button", { name: "Search", exact: true }).waitFor()
    await page.keyboard.press("ControlOrMeta+k")
    await page.getByPlaceholder(search).fill("connec")
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL("/connectors")
    await expect(page.getByPlaceholder(search)).toHaveCount(0)
  })

  test("opens a workflow by its name, also from the builder", async ({ page }) => {
    const { id, name } = await openNewWorkflow(page)
    await page.goto("/settings")
    await page.getByRole("button", { name: "Search", exact: true }).click()
    await page.getByPlaceholder(search).fill(name)
    await page.getByRole("option", { name }).click()
    await expect(page).toHaveURL(`/builder?workflow=${id}`)
    await expect(page.getByTestId("builder-toolbar")).toBeVisible()
    await expect(page.getByRole("dialog")).toHaveCount(0)

    await page.keyboard.press("ControlOrMeta+k")
    await expect(page.getByRole("dialog")).toHaveCount(1)
    await page.getByPlaceholder("Search commands...").fill("Runs")
    await page.getByRole("option", { name: "Runs" }).click()
    await expect(page).toHaveURL("/runs")
  })

  test("opens an agent by its name", async ({ page }) => {
    const name = `E2E ${crypto.randomUUID()}`
    const res = await page.request.post("/api/agents", {
      data: { name, model: "openai/gpt-4o", systemPrompt: "Help.", tools: [] },
    })
    expect(res.ok()).toBe(true)
    await page.goto("/runs")
    await page.getByRole("button", { name: "Search", exact: true }).click()
    await page.getByPlaceholder(search).fill(name)
    await page.getByRole("option", { name }).click()
    await expect(page.getByRole("dialog").getByLabel("Name")).toHaveValue(name)
    await page.keyboard.press("Escape")
    await expect(page).toHaveURL("/agents")
  })
})
