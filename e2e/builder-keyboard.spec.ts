import { test, expect } from "@playwright/test"
import { chain, nodeOf, openNewWorkflow, savedWorkflow } from "./open-workflow"

test("the arrow keys move the selected node, and the place is saved", async ({ page }) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  await nodeOf(page, "agent").focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowDown")
  await expect
    .poll(async () => (await savedWorkflow(page, workflow)).nodes[1].position)
    .toEqual({ x: 300, y: 40 })
})

test("the arrow keys also save the place when a button of the node has the focus", async ({
  page,
}) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  await nodeOf(page, "agent").click()
  await nodeOf(page, "agent").getByRole("button", { name: "Add the next node" }).focus()
  await page.keyboard.press("ArrowDown")
  await expect(nodeOf(page, "agent")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 300, 20)")
  await expect
    .poll(async () => (await savedWorkflow(page, workflow)).nodes[1].position)
    .toEqual({ x: 300, y: 20 })
})

test("many steps with the arrow keys are one move, also with a slow server", async ({ page }) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  let saves = 0
  await page.route("**/nodes/agent", async (route) => {
    saves++
    await new Promise((resolve) => setTimeout(resolve, 250))
    await route.continue()
  })
  await nodeOf(page, "agent").focus()
  await page.keyboard.press("Enter")
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("ArrowDown")
    await page.waitForTimeout(150)
  }
  const yOf = async () => (await savedWorkflow(page, workflow)).nodes[1].position.y
  await expect.poll(yOf).toBe(120)
  await expect(nodeOf(page, "agent")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 300, 120)")
  expect(saves).toBe(1)

  await page.getByRole("button", { name: "Undo" }).click()
  await expect.poll(yOf).toBe(0)
})

test("a step while the last one is saved starts from where the node is", async ({ page }) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  await page.route("**/nodes/agent", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    await route.continue()
  })
  await nodeOf(page, "agent").focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowDown")
  // The first step goes to the server after 400 ms, and comes back after 700 ms.
  await page.waitForTimeout(550)
  await page.keyboard.press("ArrowDown")
  await page.waitForTimeout(300)
  await page.keyboard.press("ArrowDown")
  const yOf = async () => (await savedWorkflow(page, workflow)).nodes[1].position.y
  await expect.poll(yOf).toBe(60)
})

test("Undo right after an arrow key does not undo the change before it", async ({ page }) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  await nodeOf(page, "start").click()
  await page.getByLabel("Label").fill("First")
  await nodeOf(page, "start").focus()
  await expect(page.getByText("Saved", { exact: true })).toBeVisible()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ControlOrMeta+z")
  const start = async () => (await savedWorkflow(page, workflow)).nodes[0]
  await expect.poll(async () => (await start()).position.y).toBe(20)
  expect((await start()).data.label).toBe("First")
})

test("a drag of two selected nodes saves the place of both", async ({ page }) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  await page.keyboard.press("ControlOrMeta+a")
  await expect(page.locator(".react-flow__node.selected")).toHaveCount(2)
  const box = (await nodeOf(page, "agent").boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 8 })
  await page.mouse.up()
  await expect
    .poll(async () => {
      const [start, agent] = (await savedWorkflow(page, workflow)).nodes
      return agent.position.y > 0 && start.position.y === agent.position.y
    })
    .toBe(true)
})

test("a drag of the selection box saves each node once", async ({ page }) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  const saves: string[] = []
  page.on("request", (request) => {
    if (request.method() === "PATCH") saves.push(new URL(request.url()).pathname)
  })
  const start = (await nodeOf(page, "start").boundingBox())!
  const agent = (await nodeOf(page, "agent").boundingBox())!
  await page.keyboard.down("Shift")
  await page.mouse.move(start.x - 20, start.y - 40)
  await page.mouse.down()
  await page.mouse.move(agent.x + agent.width + 20, agent.y + agent.height + 40, { steps: 8 })
  await page.mouse.up()
  await page.keyboard.up("Shift")

  const box = (await page.locator(".react-flow__nodesselection-rect").boundingBox())!
  // Between the two nodes, there is only the box.
  await page.mouse.move((start.x + start.width + agent.x) / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move((start.x + start.width + agent.x) / 2, box.y + 200, { steps: 8 })
  await page.mouse.up()
  await expect
    .poll(async () => {
      const { nodes } = await savedWorkflow(page, workflow)
      return nodes.every(({ position }) => position.y > 0)
    })
    .toBe(true)
  // A second save would come right after the first one, or with the delay of the arrow keys.
  await page.waitForTimeout(1000)
  expect(saves.sort()).toEqual(
    ["agent", "start"].map((id) => `/api/workflows/${workflow.id}/nodes/${id}`),
  )
})
