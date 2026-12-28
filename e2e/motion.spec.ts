import { test, expect, type Locator, type Page } from "@playwright/test"
import { chain, nodeOf, openNewWorkflow, runWorkflow } from "./open-workflow"

const writerWorkflow = {
  ...chain("start", "agent", "end"),
  connections: [
    { id: "in", sourceId: "start", targetId: "agent" },
    { id: "out", sourceId: "agent", targetId: "end" },
  ],
}
const movingParts = (page: Page) =>
  page.locator(".react-flow__node .animate-in, .react-flow__edge .animate-draw-line")

test("only a node and a connection that the user adds have motion", async ({ page }) => {
  await openNewWorkflow(page, { nodes: writerWorkflow.nodes.slice(0, 2) })
  await expect(nodeOf(page, "agent")).toBeVisible()
  await expect(movingParts(page)).toHaveCount(0)

  await nodeOf(page, "agent").click()
  await page.getByRole("button", { name: "Add the next node" }).click()
  await page.getByRole("option", { name: "End" }).click()
  await expect(page.locator(".react-flow__node")).toHaveCount(3)
  await expect(movingParts(page)).toHaveCount(2)
})

test("a step that the user deletes comes back with the Undo of the message", async ({ page }) => {
  await openNewWorkflow(page, writerWorkflow)
  await nodeOf(page, "agent").click()
  await page.keyboard.press("Delete")
  const message = page.getByRole("listitem").filter({ hasText: 'Deleted "Writer"' })
  await expect(nodeOf(page, "agent")).toHaveCount(0)
  await message.getByRole("button", { name: "Undo" }).click()
  await expect(nodeOf(page, "agent")).toBeVisible()
  await expect(page.locator(".react-flow__edge")).toHaveCount(2)
  await expect(message).toHaveCount(0)
})

test("a user who holds the Delete key deletes one time, and keeps the message", async ({
  page,
}) => {
  const workflow = await openNewWorkflow(page, writerWorkflow)
  let requests = 0
  await page.route(`**/api/workflows/${workflow.id}{,/**}`, async (route) => {
    requests++
    await new Promise((resolve) => setTimeout(resolve, 250))
    await route.continue()
  })
  await nodeOf(page, "agent").click()
  for (let i = 0; i < 5; i++) await page.keyboard.down("Delete")
  await page.keyboard.up("Delete")
  const message = page.getByRole("listitem").filter({ hasText: 'Deleted "Writer"' })
  await expect(message).toBeVisible()
  await expect(page.getByRole("button", { name: "Undo", exact: true }).first()).toBeEnabled()
  await expect(message).toBeVisible()
  expect(requests).toBe(1)
})

test("the message with Undo goes away when the user types in another step", async ({ page }) => {
  await openNewWorkflow(page, writerWorkflow)
  await nodeOf(page, "agent").click()
  await page.keyboard.press("Delete")
  const message = page.getByRole("listitem").filter({ hasText: 'Deleted "Writer"' })
  await expect(message).toBeVisible()
  // Its Undo would write the workflow without the new text.
  await page.route("**/nodes/end", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000))
    await route.continue()
  })
  await nodeOf(page, "end").click()
  await page.getByLabel("Label").pressSequentially("ed")
  await expect(message).toHaveCount(0, { timeout: 1500 })
})

test.describe("With less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } })

  /** Opens something, and gives each place and size that it had in the first half of a second. */
  const placesOf = async (target: Locator, open: () => Promise<void>) => {
    const page = target.page()
    await page.evaluate(() => {
      const places = new Map<Element, Set<string>>()
      const watch = () => {
        for (const element of document.querySelectorAll("[role=dialog], [role=menu], aside")) {
          const { x, y, width, height } = element.getBoundingClientRect()
          if (!places.has(element)) places.set(element, new Set())
          places.get(element)!.add([x, y, width, height].map(Math.round).join())
        }
        requestAnimationFrame(watch)
      }
      Object.assign(window, { places })
      watch()
    })
    await open()
    await expect(target).toBeVisible()
    await page.waitForTimeout(500)
    return target.evaluate((element) => [
      ...(window as unknown as { places: Map<Element, Set<string>> }).places.get(element)!,
    ])
  }

  test("a dialog opens in its place", async ({ page }) => {
    await page.goto("/agents")
    const places = await placesOf(page.getByRole("dialog"), () =>
      page.getByRole("button", { name: "New Agent" }).first().click(),
    )
    expect(places).toHaveLength(1)
  })

  test("the menu on a phone opens in its place", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto("/runs")
    const places = await placesOf(page.getByRole("dialog"), () =>
      page.getByRole("button", { name: "Open menu" }).click(),
    )
    expect(places).toHaveLength(1)
  })

  test("a run shows the active connection with a thicker line, and only the spinner turns", async ({
    page,
  }) => {
    await openNewWorkflow(page, writerWorkflow)
    await runWorkflow(page, "Hello")
    await expect(nodeOf(page, "agent")).toContainText("Running")
    const line = page.locator(".animate-flow-dash")
    await expect(line).toHaveCSS("stroke-width", "4px")
    const endless = await page.evaluate(() =>
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations === Infinity)
        .map((animation) => (animation as CSSAnimation).animationName),
    )
    expect([...new Set(endless)]).toEqual(["spin"])
  })
})
