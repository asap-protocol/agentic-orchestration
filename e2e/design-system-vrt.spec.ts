import { test, expect, type Page } from "@playwright/test"
import { nodeOf, openNewWorkflow, runWorkflow } from "./open-workflow"

// The images come from Linux, as in CI, because text looks different on each system.
// After an intended change of the look, make them again with Docker, in the root of the repo:
//   docker run --rm --ipc=host -v "$PWD:/repo" mcr.microsoft.com/playwright:v1.58.2-noble bash -ec '
//     mkdir /app; cd /app
//     tar -C /repo --exclude=./node_modules --exclude=./.next --exclude=./.env* -c . | tar -x
//     corepack enable
//     pnpm install --frozen-lockfile
//     pnpm run build
//     pnpm run test:e2e:ci design-system-vrt --update-snapshots
//     cp -r e2e/design-system-vrt.spec.ts-snapshots /repo/e2e/'
test.skip(process.platform !== "linux", "The images are from Linux")

const NOW = new Date("2026-01-15T12:00:00Z")
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString()

const agents = [
  {
    id: "a1",
    name: "Research Assistant",
    description: "Finds sources and writes a short summary.",
    model: "openai/gpt-4o",
    systemPrompt: "Find sources.",
    tools: ["web-search", "calculator"],
    createdAt: minutesAgo(900),
    updatedAt: minutesAgo(30),
  },
]
const workflow = {
  id: "w1",
  name: "Support Routing",
  description: "",
  nodes: [],
  connections: [],
  version: 1,
  createdAt: minutesAgo(900),
  updatedAt: minutesAgo(9),
}
const runs = ["completed", "running", "failed", "paused"].map((status, i) => ({
  id: `r${i}`,
  workflowId: workflow.id,
  status,
  startedAt: minutesAgo(5 + i * 50),
  completedAt: minutesAgo(4 + i * 50),
  context: { input: "Hi", variables: {}, messages: [] },
  logs: [],
}))

/** Opens a workflow of three steps, and answers its run with this one update. */
async function showRun(page: Page, answer: string | null, update: Record<string, unknown>) {
  const messages = answer ? [{ role: "assistant", content: answer }] : []
  await page.addInitScript(
    (line) => {
      const realFetch = window.fetch
      window.fetch = async (url, init) => {
        if (!String(url).endsWith("/execute")) return realFetch(url, init)
        const body = new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode(line))
            // A run that works keeps its connection open.
            if (!line.includes('"status":"running"')) controller.close()
          },
        })
        return new Response(body)
      }
    },
    `${JSON.stringify({ startedAt: minutesAgo(1), context: { messages }, ...update })}\n`,
  )
  await openNewWorkflow(page, {
    name: "Visual test",
    nodes: (["start", "agent", "end"] as const).map((type, i) => ({
      id: type,
      type,
      position: { x: i * 300, y: 0 },
      data: { label: type },
    })),
    connections: [
      { id: "c1", sourceId: "start", targetId: "agent" },
      { id: "c2", sourceId: "agent", targetId: "end" },
    ],
  })
  await runWorkflow(page, "Hello there")
}
const logOf = (nodeId: string, type: string, message: string) => ({
  id: nodeId,
  nodeId,
  type,
  message,
  timestamp: minutesAgo(1),
})
const startLog = logOf("start", "info", "Workflow execution started")

const pages: Record<string, (page: Page) => Promise<unknown>> = {
  home: async (page) => {
    await page.route("**/api/workflows", (route) => route.fulfill({ json: [workflow] }))
    await page.goto("/")
    await expect(page.getByRole("link", { name: "Support Routing" }).first()).toBeVisible()
  },
  agents: async (page) => {
    await page.goto("/agents")
    await expect(page.getByText("Research Assistant")).toBeVisible()
  },
  connectors: async (page) => {
    await page.goto("/connectors")
    await expect(page.getByText("Showing 10 connectors")).toBeVisible()
  },
  tools: async (page) => {
    await page.goto("/tools")
    await expect(page.getByText("Showing 5 tools")).toBeVisible()
  },
  templates: async (page) => {
    await page.goto("/templates")
    await expect(page.getByRole("heading", { name: "Popular Templates" })).toBeVisible()
  },
  runs: async (page) => {
    await page.route("**/api/workflows", (route) => route.fulfill({ json: [workflow] }))
    await page.goto("/runs")
    await expect(page.getByText("Showing 4 runs")).toBeVisible()
  },
  run: async (page) => {
    const nodes = ["start", "agent"].map((id) => ({ id, type: id, data: { label: id } }))
    const logs = [startLog, logOf("agent", "success", "Agent response generated")]
    const context = { ...runs[0].context, messages: [{ role: "assistant", content: "Hello" }] }
    await page.route("**/api/workflows/w1", (route) =>
      route.fulfill({ json: { ...workflow, nodes } }),
    )
    await page.route("**/api/executions/r0", (route) =>
      route.fulfill({ json: { ...runs[0], context, logs } }),
    )
    await page.goto("/runs/r0")
    await expect(page.getByRole("list", { name: "Steps" })).toContainText("agent")
  },
  settings: async (page) => {
    await page.goto("/settings")
    await expect(page.getByRole("button", { name: "Emerald" })).toBeVisible()
  },
  builder: async (page) => {
    await openNewWorkflow(page, {
      name: "Visual test",
      nodes: (["start", "agent", "guardrail", "mcp", "end"] as const).map((type, i) => ({
        id: type,
        type,
        position: { x: (i % 3) * 320, y: Math.floor(i / 3) * 200 },
        data: { label: type },
      })),
      connections: [{ id: "c1", sourceId: "start", targetId: "agent" }],
    })
    await nodeOf(page, "agent").click()
    await expect(page.getByLabel("Label")).toHaveValue("agent")
  },
  "run-running": async (page) => {
    await showRun(page, null, { status: "running", currentNodeId: "agent", logs: [startLog] })
    await expect(nodeOf(page, "agent")).toContainText("Running")
  },
  "run-done": async (page) => {
    await showRun(page, "Hello to you too", {
      status: "completed",
      completedAt: minutesAgo(0),
      logs: [
        startLog,
        logOf("agent", "success", "Agent response generated"),
        logOf("end", "success", "Workflow completed"),
      ],
    })
    await expect(page.getByText("Hello to you too")).toBeVisible()
  },
  "run-failed": async (page) => {
    await showRun(page, null, {
      status: "failed",
      completedAt: minutesAgo(0),
      currentNodeId: "agent",
      error: "The model is not available",
      logs: [startLog, logOf("agent", "error", "The model is not available")],
    })
    await expect(nodeOf(page, "agent")).toContainText("Failed")
  },
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`Design System VRT — ${theme} mode`, () => {
    test.use({ viewport: { width: 1440, height: 900 } })

    for (const [name, open] of Object.entries(pages)) {
      test(`${name} (${theme})`, async ({ page }) => {
        // The app reads the theme from this key and starts in dark, so emulateMedia changes nothing.
        await page.addInitScript((t) => localStorage.setItem("agent-builder-theme", t), theme)
        await page.clock.setFixedTime(NOW)
        await page.route("**/api/agents", (route) => route.fulfill({ json: agents }))
        await page.route("**/api/executions", (route) => route.fulfill({ json: runs }))
        await open(page)
        await expect(page.locator("html")).toHaveClass(new RegExp(theme))
        await expect(page).toHaveScreenshot(`${name}-${theme}.png`, {
          // A status badge in the wrong color changes about 80 pixels.
          maxDiffPixels: 50,
          // The app fonts have no ⌘, so each machine draws it with a different system font.
          mask: [page.getByText("⌘K")],
        })
      })
    }
  })
}
