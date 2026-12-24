import { test, expect } from "@playwright/test"
import type { Workflow } from "../src/lib/workflow-types"
import { openNewWorkflow, runWorkflow } from "./open-workflow"

test.use({ viewport: { width: 1440, height: 900 } })

test("from an empty canvas to a result", async ({ page }) => {
  await openNewWorkflow(page)
  await page.getByRole("button", { name: "Start with an agent" }).click()
  await expect(page.locator(".react-flow__node")).toHaveCount(3)
  await expect(page.getByText("This workflow is empty")).toHaveCount(0)

  // The agent is selected, so its properties are open.
  await page.getByRole("textbox", { name: "System Prompt" }).fill("You are a poet.")
  await runWorkflow(page, "Write about rain")
  await expect(page.getByText("Answer to: Write about rain")).toBeVisible()
  await expect(page.getByRole("list", { name: "Before you run" })).toHaveCount(0)
})

test("a workflow without a Start does not run, and says what is missing", async ({ page }) => {
  await openNewWorkflow(page)
  await page.getByRole("button", { name: "Run", exact: true }).click()
  await page.getByPlaceholder("Enter your message...").fill("Hello")
  await expect(page.getByRole("button", { name: "Run Workflow" })).toBeDisabled()
  await expect(page.getByRole("list", { name: "Before you run" })).toContainText("Add a Start node")
})

test("the + of a node adds the next one, and a problem opens its node", async ({ page }) => {
  const { id } = await openNewWorkflow(page, {
    nodes: [
      { id: "start", type: "start", position: { x: 0, y: 0 }, data: { label: "Start" } },
      { id: "route", type: "condition", position: { x: 300, y: 0 }, data: { label: "Route" } },
    ],
    connections: [{ id: "c", sourceId: "start", targetId: "route" }],
  })
  const addNext = async (nodeId: string, label: string) => {
    await page.locator(`.react-flow__node[data-id="${nodeId}"]`).click()
    await page.getByRole("button", { name: "Add the next node" }).click()
    await expect(page.getByRole("option", { name: "Start" })).toHaveCount(0)
    await page.getByRole("option", { name: label }).click()
  }

  await addNext("route", "Agent")
  // The new line is a branch, so it asks for its label.
  await page.getByRole("textbox", { name: "Branch label" }).fill("yes")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("button", { name: "yes" })).toBeVisible()
  await addNext("route", "End")
  await page.getByRole("textbox", { name: "Branch label" }).fill("else")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("button", { name: "else", exact: true })).toBeVisible()

  const { nodes, connections }: Workflow = await (
    await page.request.get(`/api/workflows/${id}`)
  ).json()
  expect(connections.map(({ sourceId, label }) => [sourceId, label])).toEqual([
    ["start", undefined],
    ["route", "yes"],
    ["route", "else"],
  ])
  const [agent, end] = nodes.slice(2)
  expect(agent.position).toEqual({ x: 600, y: 0 })
  expect(end.position.x).toBe(600)
  expect(end.position.y).toBeGreaterThanOrEqual(64)

  await page.getByRole("button", { name: "Run", exact: true }).click()
  await page.getByRole("button", { name: "New Agent has no system prompt." }).click()
  await expect(page.getByRole("textbox", { name: "System Prompt" })).toBeVisible()
})
