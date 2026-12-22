import { expect, type Page } from "@playwright/test"
import type { Workflow } from "../src/lib/workflow-types"

/** Tests run in parallel in one workspace, so each one works in a workflow of its own. */
export async function openNewWorkflow(page: Page, content: Partial<Workflow> = {}) {
  const res = await page.request.post("/api/workflows", {
    data: { name: `E2E ${crypto.randomUUID()}`, ...content },
  })
  const workflow: Workflow = await res.json()
  await page.goto(`/builder?workflow=${workflow.id}`)
  await expect(page.getByTestId("builder-toolbar")).toBeVisible({ timeout: 25_000 })
  return workflow
}
