import { test, expect } from "@playwright/test"
import type { Workflow } from "../src/lib/workflow-types"
import { chain, nodeOf, openNewWorkflow, savedWorkflow } from "./open-workflow"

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

test('"Connect to…" lists the nodes that can come next, and connects one', async ({ page }) => {
  const opened = await openNewWorkflow(page, {
    ...chain("start", "agent", "end"),
    connections: [{ id: "old", sourceId: "start", targetId: "agent" }],
  })
  await nodeOf(page, "agent").click({ button: "right" })
  await page.getByRole("menuitem", { name: "Connect to…" }).click()
  const targets = page.getByRole("menu", { name: "Connect to…" }).getByRole("menuitem")
  await expect(targets).toHaveText([/^Finish/])
  await targets.click()
  await expect(page.locator(".react-flow__edge")).toHaveCount(2)

  const workflow = await savedWorkflow(page, opened)
  expect(workflow.connections[1]).toMatchObject({ sourceId: "agent", targetId: "end" })

  // The end has nothing after it.
  await nodeOf(page, "end").click({ button: "right" })
  await expect(page.getByRole("menuitem", { name: "Copy" })).toBeVisible()
  await expect(page.getByRole("menuitem", { name: "Connect to…" })).toHaveCount(0)
})
