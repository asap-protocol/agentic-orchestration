import { test, expect } from "@playwright/test"
import { nodeOf, openNewWorkflow, runWorkflow } from "./open-workflow"

test("from a run on the canvas to its page, and back", async ({ page }) => {
  const workflow = await openNewWorkflow(page, {
    nodes: (["start", "agent", "end"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 300, y: 0 },
      data: { label: type === "agent" ? "Writer" : type },
    })),
    connections: [
      { id: "in", sourceId: "start", targetId: "agent" },
      { id: "out", sourceId: "agent", targetId: "end" },
    ],
  })
  await runWorkflow(page, "Hello there")
  await expect(page.getByText("Answer to: Hello there")).toBeVisible()

  await page.getByRole("link", { name: "See all runs of this workflow" }).click()
  await expect(page).toHaveURL(`/runs?workflowId=${workflow.id}`)
  await expect(page.getByRole("heading", { name: "Today" })).toBeVisible()
  await expect(page.getByRole("combobox", { name: "Filter by workflow" })).toHaveText(workflow.name)
  const run = page.getByRole("main").getByRole("listitem")
  await expect(run).toHaveCount(1)
  await expect(run).toContainText(workflow.name)
  await expect(run).toContainText("Completed")

  await run.getByRole("link").click()
  await expect(page).toHaveURL(/\/runs\/[\w-]+$/)
  const firstRunUrl = page.url()
  await expect(page.getByRole("heading", { name: `Run of ${workflow.name}` })).toBeVisible()
  await expect(page.getByText("Hello there", { exact: true })).toBeVisible()
  const steps = page.getByRole("list", { name: "Steps" }).getByRole("listitem")
  await expect(steps).toHaveCount(3)
  await expect(steps.nth(1)).toContainText("Writer")
  await expect(steps.nth(1)).toContainText("Answer to: Hello there")

  await page.getByRole("button", { name: "Run again" }).click()
  await expect(page).not.toHaveURL(firstRunUrl)
  await expect(page).toHaveURL(/\/runs\/[\w-]+$/)
  await expect(page.getByText("Completed", { exact: true })).toBeVisible()
  await expect(page.getByText("Hello there", { exact: true })).toBeVisible()

  await page.getByRole("link", { name: "Open in builder" }).click()
  const panel = page.getByRole("region", { name: "Run" })
  await expect(panel.getByText("Answer to: Hello there")).toBeVisible({ timeout: 25_000 })
  await expect(nodeOf(page, "agent").getByLabel("Done")).toBeVisible()
  const message = panel.getByRole("textbox", { name: "Message" })
  await expect(message).toHaveValue("Hello there")

  // The next run is a new one, so the address does not name the old one.
  await message.fill("Hi again")
  await page.keyboard.press("Enter")
  await expect(panel.getByText("Answer to: Hi again")).toBeVisible()
  await expect(page).toHaveURL(`/builder?workflow=${workflow.id}`)
})

test("the address of a run that does not exist says so", async ({ page }) => {
  await page.goto("/runs/nope")
  await expect(page.getByText("This run does not exist")).toBeVisible()
  await page.getByRole("link", { name: "See all runs" }).click()
  await expect(page).toHaveURL("/runs")
})

test("the run in the address of the builder cannot name another route", async ({ page }) => {
  const { id } = await openNewWorkflow(page)
  await page.goto(`/builder?workflow=${id}&run=../../api/workflows`)
  await expect(page.getByText(/^Could not open the run/)).toBeVisible({ timeout: 25_000 })
  await expect(page.getByTestId("builder-toolbar")).toBeVisible()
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
