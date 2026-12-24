import { test, expect } from "@playwright/test"
import { openNewWorkflow } from "./open-workflow"

test("a run of a workflow shows in the run history", async ({ page }) => {
  const workflow = await openNewWorkflow(page, {
    nodes: (["start", "end"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 400, y: 0 },
      data: { label: type },
    })),
    connections: [{ id: "c", sourceId: "start", targetId: "end" }],
  })
  await page.getByRole("button", { name: "Run", exact: true }).click()
  await page.getByPlaceholder("Enter your message...").fill("Hello there")
  await page.getByRole("button", { name: "Run Workflow" }).click()
  await expect(page.getByText("Completed", { exact: true })).toBeVisible()

  await page.getByRole("link", { name: "See all runs of this workflow" }).click()
  await expect(page).toHaveURL(`/runs?workflowId=${workflow.id}`)
  await expect(page.getByRole("heading", { name: "Runs", exact: true })).toBeVisible()
  const run = page.getByRole("main").getByRole("listitem")
  await expect(run).toHaveCount(1)
  await expect(run).toContainText(workflow.name)
  await expect(run).toContainText("Completed")

  await run.getByRole("button").click()
  const details = page.getByRole("dialog", { name: `Run of ${workflow.name}` })
  await expect(details.getByText("Hello there")).toBeVisible()
  await expect(details.getByText("Workflow execution completed")).toBeVisible()
})

test("a workspace without runs of a workflow does not show invented ones", async ({ page }) => {
  const { id } = await openNewWorkflow(page)
  await page.goto(`/runs?workflowId=${id}`)
  await expect(page.getByText("No runs found")).toBeVisible()
  await expect(page.getByText("Research Assistant")).toHaveCount(0)
})

test("a run says which steps are simulated", async ({ page }) => {
  await openNewWorkflow(page, {
    nodes: (["start", "guardrail", "end"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 400, y: 0 },
      data: { label: type },
    })),
    connections: [
      { id: "c1", sourceId: "start", targetId: "guardrail" },
      { id: "c2", sourceId: "guardrail", targetId: "end" },
    ],
  })
  const tagOn = (id: string) =>
    page.locator(`.react-flow__node[data-id="${id}"]`).getByText("Simulated")
  await expect(tagOn("guardrail")).toBeVisible()
  await expect(tagOn("end")).toHaveCount(0)

  await page.getByRole("button", { name: "Run", exact: true }).click()
  await page.getByPlaceholder("Enter your message...").fill("Hello there")
  await page.getByRole("button", { name: "Run Workflow" }).click()
  await expect(page.getByText("This run has simulated steps.")).toBeVisible()
})

test("a run that the server stops says so", async ({ page }) => {
  await openNewWorkflow(page, {
    nodes: [{ id: "start", type: "start", position: { x: 0, y: 0 }, data: { label: "start" } }],
  })
  await page.route("**/execute", (route) =>
    route.fulfill({ status: 504, contentType: "text/plain", body: "FUNCTION_INVOCATION_TIMEOUT" }),
  )
  await page.getByRole("button", { name: "Run", exact: true }).click()
  await page.getByPlaceholder("Enter your message...").fill("Hello there")
  await page.getByRole("button", { name: "Run Workflow" }).click()
  await expect(page.getByText("The server answered 504")).toBeVisible()
})
