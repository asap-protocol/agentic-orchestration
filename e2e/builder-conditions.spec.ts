import { test, expect } from "@playwright/test"
import type { Workflow } from "../src/lib/workflow-types"
import { openNewWorkflow, runWorkflow } from "./open-workflow"

test.use({ viewport: { width: 1440, height: 900 } })

for (const [message, agent, otherAgent] of [
  ["My invoice is wrong", "Billing Support Agent", "Technical Support Agent"],
  ["The app crashes", "Technical Support Agent", "Billing Support Agent"],
]) {
  test(`Customer Support sends "${message}" to ${agent}`, async ({ page }) => {
    const res = await page.request.post("/api/templates/customer-support-routing", { data: {} })
    const { id }: Workflow = await res.json()
    await page.goto(`/builder?workflow=${id}`)
    await runWorkflow(page, message)
    await expect(page.getByText("Completed", { exact: true })).toBeVisible()
    const steps = page.getByRole("list", { name: "Steps" })
    await expect(steps).toContainText(agent)
    await expect(steps).not.toContainText(otherAgent)
  })
}

test("a new branch asks for its label, and the label can change", async ({ page }) => {
  const { id } = await openNewWorkflow(page, {
    nodes: (["condition", "end"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 300, y: 0 },
      data: { label: type === "end" ? "Finish" : "Route" },
    })),
  })
  const savedLabels = async () => {
    const workflow: Workflow = await (await page.request.get(`/api/workflows/${id}`)).json()
    return workflow.connections.map(({ label }) => label)
  }

  const nodeOf = (nodeId: string) => page.locator(`.react-flow__node[data-id="${nodeId}"]`)
  await nodeOf("condition")
    .locator('[data-handleid="output"]')
    .dragTo(nodeOf("end").locator('[data-handleid="input"]'))
  const field = page.getByRole("textbox", { name: "Branch label" })
  await expect(field).toBeFocused()
  await field.fill("billing")
  await field.press("Enter")
  await expect(page.getByRole("button", { name: "billing" })).toBeVisible()
  expect(await savedLabels()).toEqual(["billing"])

  await nodeOf("condition").click()
  const inPanel = page.getByRole("textbox", { name: "Label of the branch to Finish" })
  await expect(inPanel).toHaveValue("billing")
  await inPanel.fill("else")
  await inPanel.press("Enter")
  await page.getByRole("button", { name: "else", exact: true }).click()
  await expect(field).toHaveValue("else")
  // A click fails when a node covers the field.
  await field.click()
  expect(await savedLabels()).toEqual(["else"])

  await page.getByRole("button", { name: "Delete connection" }).click()
  await expect(page.locator(".react-flow__edge")).toHaveCount(0)
})
