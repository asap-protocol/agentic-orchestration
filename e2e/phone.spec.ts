import { test, expect, type Page } from "@playwright/test"
import { NAV_PAGES } from "../src/components/nav-pages"
import type { RunSummary } from "../src/lib/workflow-types"
import { openNewWorkflow, runWorkflow } from "./open-workflow"

test.use({ viewport: { width: 390, height: 844 } })

const LONG = "A-name-without-any-space-that-a-phone-has-no-room-for-in-one-line"
const now = new Date().toISOString()

const lists: Record<string, unknown> = {
  agents: [
    {
      id: "a",
      name: LONG,
      description: LONG,
      model: LONG,
      systemPrompt: "",
      tools: ["web_search"],
    },
  ],
  workflows: [{ id: "w", name: LONG, nodes: [], connections: [] }],
  executions: ["completed", "failed"].map((status) => ({
    id: status,
    workflowId: "w",
    status,
    startedAt: now,
    completedAt: now,
    context: { input: LONG, variables: {}, messages: [] },
    logs: [],
  })),
  "mcp/servers": [
    { id: "m", name: LONG, url: `https://${LONG}.example.com`, tools: [{ name: LONG }] },
  ],
}

async function expectNoSidewaysScroll(page: Page) {
  const tooWide = await page.evaluate(() =>
    [document.documentElement, document.querySelector("main")!]
      .filter((element) => element.scrollWidth > element.clientWidth)
      .map(
        ({ tagName, scrollWidth, clientWidth }) => `${tagName}: ${scrollWidth} > ${clientWidth}`,
      ),
  )
  expect(tooWide).toEqual([])
}

for (const path of [...NAV_PAGES.map(({ href }) => href), "/setup"]) {
  test(`${path} does not scroll sideways on a phone`, async ({ page }) => {
    // The builder opens a workflow of the server.
    const mocked = path === "/builder" ? [] : Object.entries(lists)
    for (const [name, rows] of mocked) {
      const dated = (rows as object[]).map((row) => ({ createdAt: now, updatedAt: now, ...row }))
      await page.route(`**/api/${name}`, (route) => route.fulfill({ json: dated }))
    }
    await page.goto(path)
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible({ timeout: 25_000 })
    await expect(page.locator('[data-slot="skeleton"]')).toHaveCount(0)
    await expectNoSidewaysScroll(page)
  })
}

test("a run does not scroll sideways on a phone", async ({ page }) => {
  const workflow = await openNewWorkflow(page, {
    name: LONG,
    nodes: (["start", "agent"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 300, y: 0 },
      data: { label: LONG },
    })),
    connections: [{ id: "c", sourceId: "start", targetId: "agent" }],
  })
  await runWorkflow(page, LONG)
  await expect(page.getByText("Completed", { exact: true })).toBeVisible()
  const runs: RunSummary[] = await (await page.request.get("/api/executions")).json()
  await page.goto(`/runs/${runs.find(({ workflowId }) => workflowId === workflow.id)!.id}`)
  await expect(page.getByRole("list", { name: "Steps" })).toBeVisible()
  await expectNoSidewaysScroll(page)
})
