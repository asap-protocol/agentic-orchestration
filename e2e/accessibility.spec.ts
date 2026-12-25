import { test, expect, type Page } from "@playwright/test"
import AxeBuilder from "@axe-core/playwright"
import { NAV_PAGES } from "../src/components/nav-pages"
import { animationsEnded, nodeOf, openNewWorkflow, runWorkflow } from "./open-workflow"

const steps = {
  nodes: (["start", "condition", "agent", "end"] as const).map((type, i) => ({
    id: type,
    type,
    position: { x: i * 280, y: 0 },
    data: { label: `The ${type} step` },
  })),
  connections: [
    { id: "c1", sourceId: "start", targetId: "condition" },
    { id: "c2", sourceId: "condition", targetId: "agent", label: "else" },
    { id: "c3", sourceId: "agent", targetId: "end" },
  ],
}

const openDialog = async (page: Page, path: string, button: string | RegExp) => {
  await page.goto(path)
  await page.getByRole("button", { name: button }).first().click()
  await expect(page.getByRole("dialog")).toBeVisible()
}
/** Uses the second server of playwright.config.ts. The first one has a session, and goes home. */
const openSignedOut = async (page: Page, path: string) => {
  test.skip(!!process.env.E2E_REUSE_SERVER, "The server in use has a session.")
  const url = new URL(path, test.info().project.use.baseURL)
  url.port = String(Number(url.port) + 1)
  await page.goto(url.href)
  await expect(page.getByRole("button", { name: /with GitHub/ })).toBeVisible()
}
const openBuilder = (page: Page) => openNewWorkflow(page, steps)
const runInBuilder = async (page: Page) => {
  await openBuilder(page)
  await runWorkflow(page, "Hello")
  await expect(page.getByText("Completed", { exact: true })).toBeVisible()
}

const views: Record<string, (page: Page) => Promise<unknown>> = {
  ...Object.fromEntries(
    NAV_PAGES.map(({ href, name }) => [name, (page: Page) => page.goto(href)] as const),
  ),
  Workflows: openBuilder,
  Runs: async (page) => {
    await runInBuilder(page)
    await page.goto("/runs")
  },
  "one run": async (page) => {
    await runInBuilder(page)
    await page.goto("/runs")
    await page.getByRole("main").getByRole("listitem").getByRole("link").first().click()
    await expect(page.getByRole("list", { name: "Steps" })).toBeVisible()
  },
  "a run that does not load": async (page) => {
    await page.route("**/api/executions/broken", (route) => route.fulfill({ status: 500 }))
    await page.goto("/runs/broken")
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible()
  },
  setup: (page) => page.goto("/setup"),
  "sign in": (page) => openSignedOut(page, "/login"),
  "sign up": (page) => openSignedOut(page, "/signup"),
  "a page that does not exist": (page) => page.goto("/nope"),
  "menu on a phone": async (page) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await openDialog(page, "/runs", "Open menu")
  },
  "search dialog": (page) => openDialog(page, "/", "Search"),
  "agent dialog": (page) => openDialog(page, "/agents", "New Agent"),
  "connector dialog": (page) => openDialog(page, "/connectors", /^Connect/),
  "MCP server dialog": (page) => openDialog(page, "/mcp", /^Add/),
  "registry dialog": (page) => openDialog(page, "/registry", /details/i),
  "empty builder": (page) => openNewWorkflow(page),
  "builder with a selected agent": async (page) => {
    await openBuilder(page)
    await nodeOf(page, "agent").click()
    await expect(page.getByLabel("Label")).toBeVisible()
  },
  "builder with a selected condition": async (page) => {
    await openBuilder(page)
    await nodeOf(page, "condition").click()
    await expect(page.getByLabel("Label", { exact: true })).toBeVisible()
  },
  "builder with the list of nodes": async (page) => {
    await openBuilder(page)
    await page.getByRole("button", { name: "Add node" }).click()
    await expect(page.getByPlaceholder("Search nodes...")).toBeVisible()
  },
  "builder with the versions": async (page) => {
    await openBuilder(page)
    await page.getByRole("button", { name: "Save version" }).click()
    await page.getByRole("button", { name: "Version history" }).click()
    await expect(page.getByRole("button", { name: /^Restore version/ })).toBeVisible()
  },
  "builder with a run": runInBuilder,
  "builder with the commands": async (page) => {
    await openBuilder(page)
    await page.keyboard.press("ControlOrMeta+k")
    await expect(page.getByRole("dialog")).toBeVisible()
  },
}

for (const [name, open] of Object.entries(views)) {
  test(`axe finds no problem: ${name}`, async ({ page }) => {
    await open(page)
    await expect(
      page.getByRole("heading", { level: 1 }).or(page.getByRole("dialog")).first(),
    ).toBeVisible()
    await page.waitForLoadState("networkidle")
    for (const theme of ["dark", "light"]) {
      await page.evaluate((t) => (document.documentElement.className = t), theme)
      await animationsEnded(page)
      const { violations } = await new AxeBuilder({ page }).analyze()
      const problems = violations.map(
        ({ id, impact, nodes }) => `${impact} ${id}: ${nodes.map(({ html }) => html).join("\n")}`,
      )
      expect(problems, theme).toEqual([])
    }
  })
}
