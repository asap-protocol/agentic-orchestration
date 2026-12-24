import { test, expect } from "@playwright/test"
import type { Workflow, WorkflowExecution } from "../src/lib/workflow-types"
import { nodeOf } from "./open-workflow"

test("a new user sees only how to start, and starts with a new workflow", async ({ page }) => {
  await page.route("**/api/workflows", (route) =>
    route.request().method() === "GET" ? route.fulfill({ json: [] }) : route.fallback(),
  )
  await page.route("**/api/executions", (route) => route.fulfill({ json: [] }))
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Start something"])
  await expect(page.getByRole("link", { name: /^Use a template/ })).toHaveAttribute(
    "href",
    "/templates",
  )
  await expect(page.getByRole("link", { name: /^Find an agent/ })).toHaveAttribute(
    "href",
    "/registry",
  )

  await page.getByRole("button", { name: /^New workflow/ }).click()
  await expect(page.getByText("This workflow is empty")).toBeVisible({ timeout: 25_000 })
})

test("a user who comes back runs the last workflow again", async ({ page }) => {
  const post = async <T>(path: string, data: object): Promise<T> =>
    (await page.request.post(path, { data })).json()
  const workflow = await post<Workflow>("/api/workflows", {
    name: "Support answers",
    nodes: (["start", "agent", "end"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 300, y: 0 },
      data: { label: type },
    })),
    connections: [
      { id: "in", sourceId: "start", targetId: "agent" },
      { id: "out", sourceId: "agent", targetId: "end" },
    ],
  })
  const run = await post<WorkflowExecution>(`/api/workflows/${workflow.id}/execute`, {
    input: "Where is my refund?",
  })
  // The other tests work in the same workspace, so the lists have only what this one made.
  const older = ["b", "c", "d"].map((id) => ({ ...workflow, id, name: `Workflow ${id}` }))
  await page.route("**/api/workflows", (route) => route.fulfill({ json: [workflow, ...older] }))
  await page.route("**/api/executions", (route) => route.fulfill({ json: [run] }))

  await page.goto("/")
  const row = page.getByRole("listitem").filter({
    has: page.getByRole("link", { name: "Run Support answers" }),
  })
  await expect(row).toContainText("Completed")
  await expect(page.getByRole("link", { name: /^Run Workflow/ })).toHaveCount(2)
  await expect(page.getByRole("link", { name: /^Support answers.*Completed/ })).toHaveAttribute(
    "href",
    `/runs/${run.id}`,
  )

  await row.getByRole("link", { name: "Run Support answers" }).click()
  const panel = page.getByRole("region", { name: "Run" })
  await expect(panel.getByText("Answer to: Where is my refund?")).toBeVisible({ timeout: 25_000 })
  await expect(nodeOf(page, "agent").getByLabel("Done")).toBeVisible()
  await expect(panel.getByRole("textbox", { name: "Message" })).toHaveValue("Where is my refund?")
})

test("Run on a workflow without a run asks for a message", async ({ page }) => {
  const res = await page.request.post("/api/workflows", { data: { name: "Never ran" } })
  const workflow: Workflow = await res.json()
  await page.route("**/api/workflows", (route) => route.fulfill({ json: [workflow] }))
  await page.route("**/api/executions", (route) => route.fulfill({ json: [] }))
  await page.goto("/")
  await expect(page.getByText("No recent run")).toBeVisible()
  await page.getByRole("link", { name: "Run Never ran" }).click()
  await expect(page.getByRole("textbox", { name: "Message" })).toHaveValue("", { timeout: 25_000 })
})
