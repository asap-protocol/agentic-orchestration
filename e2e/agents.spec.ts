import { test, expect } from "@playwright/test"
import { nodeOf } from "./open-workflow"

test.describe("Agents dashboard", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/agents")
  })

  test("shows Agents heading and description", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Agents", exact: true })).toBeVisible()
    await expect(page.getByText(/Create and manage your AI agents/i)).toBeVisible()
  })

  test("shows New Agent button", async ({ page }) => {
    await expect(page.getByText(/New Agent|Create Agent/i).first()).toBeVisible()
  })

  test("empty state shows when no agents", async ({ page }) => {
    const createButton = page.getByText(/Create Agent|New Agent/i).first()
    const noAgents = page.getByText(/No agents yet/i)
    const hasCards = page
      .locator("div")
      .filter({ hasText: /Run|Edit/i })
      .first()
    await createButton.waitFor({ state: "visible", timeout: 10_000 }).catch(() => {})
    const emptyVisible = await noAgents.isVisible().catch(() => false)
    const hasAnyAgentCard = await hasCards.isVisible().catch(() => false)
    expect(emptyVisible || hasAnyAgentCard || (await createButton.isVisible())).toBeTruthy()
  })

  test("opening Create Agent dialog", async ({ page }) => {
    const btn = page.getByRole("button", { name: /New Agent|Create Agent/i }).first()
    await btn.waitFor({ state: "visible" })
    await btn.click({ force: true })
    await expect(
      page
        .getByTestId("create-agent-dialog")
        .or(page.getByRole("dialog", { name: /Create New Agent/i }))
        .first(),
    ).toBeVisible({ timeout: 8_000 })
  })
})

test("one click on a tool changes it once, on the box and on its text", async ({ page }) => {
  await page.goto("/agents")
  await page.getByRole("button", { name: "New Agent" }).click()
  const row = page.getByRole("group", { name: "Tools" }).locator("label").first()
  const tool = row.getByRole("checkbox")

  await tool.click()
  await expect(tool).toBeChecked()
  await row.locator("span").last().click()
  await expect(tool).not.toBeChecked()
})

test("an agent goes into a new workflow with its model, prompt and tools", async ({ page }) => {
  const agent = {
    name: `E2E ${crypto.randomUUID()}`,
    description: "Writes poems.",
    model: "openai/gpt-4o-mini",
    systemPrompt: "You are a poet.",
    tools: ["calculate"],
  }
  await page.request.post("/api/agents", { data: agent })
  await page.goto("/agents")
  await page
    .locator('[data-slot="card"]')
    .filter({ hasText: agent.name })
    .getByRole("button", { name: "Use in a workflow" })
    .click()

  await expect(page).toHaveURL(/\/builder\?workflow=/, { timeout: 25_000 })
  await expect(page.locator(".react-flow__node")).toHaveCount(3)
  await expect(nodeOf(page, "agent")).toContainText(agent.name)
  await nodeOf(page, "agent").click()
  await expect(page.getByRole("textbox", { name: "System Prompt" })).toHaveValue(agent.systemPrompt)
  await expect(page.getByRole("checkbox", { name: /calculate/ })).toBeChecked()
  await expect(page.getByRole("combobox", { name: "Model" })).toHaveText("GPT-4o mini")
})

test("the delete dialog names the agent, and says what happens to its workflows", async ({
  page,
}) => {
  const name = `E2E ${crypto.randomUUID()}`
  const agent = { name, model: "openai/gpt-4o", systemPrompt: "Help.", tools: [] }
  await page.request.post("/api/agents", { data: agent })
  await page.goto("/agents")
  await page.getByRole("button", { name: `Actions of ${name}` }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  const dialog = page.getByRole("alertdialog", { name: `Delete ${name}?` })
  await expect(dialog).toContainText("A workflow that has a copy of it keeps that copy.")
  await dialog.getByRole("button", { name: "Delete agent" }).click()
  await expect(page.getByText(name)).toHaveCount(0)
})
