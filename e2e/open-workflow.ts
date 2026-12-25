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

/** Nodes in a row: "Start", "Writer" and "Finish". */
export const chain = (...types: ("start" | "agent" | "end")[]) => ({
  nodes: types.map((type, i) => ({
    id: type,
    type,
    position: { x: i * 300, y: 0 },
    data: { label: { start: "Start", agent: "Writer", end: "Finish" }[type] },
  })),
})

export const savedWorkflow = async (page: Page, { id }: Workflow): Promise<Workflow> =>
  (await page.request.get(`/api/workflows/${id}`)).json()

/** A menu grows and a fade changes the contrast until its end. A spinner has no end. */
export const animationsEnded = (page: Page) =>
  page.evaluate(async () => {
    const animations = document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
    await Promise.allSettled(animations.map(({ finished }) => finished))
  })

export async function addNode(page: Page, label: string) {
  await page.getByRole("button", { name: "Add node" }).click()
  await page.getByRole("option", { name: label }).click()
}

export async function runWorkflow(page: Page, message: string) {
  await page.getByRole("button", { name: "Run", exact: true }).click()
  await page.getByPlaceholder("Enter your message...").fill(message)
  await page.getByRole("button", { name: "Run Workflow" }).click()
}

export const nodeOf = (page: Page, id: string) => page.locator(`.react-flow__node[data-id="${id}"]`)
