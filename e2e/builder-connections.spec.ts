import { test, expect } from "@playwright/test"
import type { Workflow } from "../src/lib/workflow-types"
import { openNewWorkflow } from "./open-workflow"

test("deleting a connection keeps one that the canvas does not show yet", async ({ page }) => {
  const { id } = await openNewWorkflow(page, {
    nodes: (["start", "agent", "end"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 400, y: 0 },
      data: { label: type },
    })),
    connections: [{ id: "old", sourceId: "start", targetId: "agent" }],
  })
  const added = await page.request.post(`/api/workflows/${id}/connections`, {
    data: { sourceId: "agent", targetId: "end" },
  })
  const { id: addedId } = await added.json()

  const line = page.locator('.react-flow__edge[data-id="old"]')
  await line.dispatchEvent("click")
  await page.getByRole("button", { name: "Delete connection" }).click()
  await expect(line).toHaveCount(0)

  await expect
    .poll(async () => {
      const workflow: Workflow = await (await page.request.get(`/api/workflows/${id}`)).json()
      return workflow.connections.map((connection) => connection.id)
    })
    .toEqual([addedId])
})
