import { test, expect } from "@playwright/test"
import { chain, nodeOf, openNewWorkflow, runWorkflow, savedWorkflow } from "./open-workflow"

test("a user builds, connects and runs a workflow, and opens the run, with no mouse", async ({
  page,
}) => {
  const workflow = await openNewWorkflow(page, chain("start"))

  await nodeOf(page, "start").focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("Tab")
  await page.keyboard.press("Tab")
  await expect(page.getByRole("button", { name: "Add the next node" })).toBeFocused()
  await page.keyboard.press("Enter")
  await page.keyboard.type("Agent")
  await page.keyboard.press("Enter")

  // The new node has the focus, and Enter goes to its fields.
  const agent = page.getByRole("group", { name: "Agent, New Agent, step 2 of 2" })
  await expect(agent).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByLabel("Label")).toBeFocused()
  await page.keyboard.press("ControlOrMeta+a")
  await page.keyboard.type("Writer")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("group", { name: "Agent, Writer, step 2 of 2" })).toBeFocused()

  await page.getByRole("button", { name: "Add node" }).focus()
  await page.keyboard.press("Enter")
  await page.keyboard.type("End")
  await page.keyboard.press("Enter")
  await expect(page.getByRole("group", { name: "End, step 3 of 3" })).toBeFocused()

  await page.getByRole("group", { name: "Agent, Writer, step 2 of 3" }).focus()
  await page.keyboard.press("Shift+F10")
  await page.getByRole("menuitem", { name: "Connect to…" }).focus()
  await page.keyboard.press("ArrowRight")
  await expect(page.getByRole("menuitem", { name: "End Step 3" })).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("group", { name: "Connection from Writer to End" })).toBeAttached()
  await expect(page.getByRole("group", { name: "Agent, Writer, step 2 of 3" })).toBeFocused()
  expect((await savedWorkflow(page, workflow)).connections).toHaveLength(2)

  await page.keyboard.press("ControlOrMeta+Enter")
  await expect(page.getByLabel("Message")).toBeFocused()
  await page.keyboard.type("Hello")
  await page.keyboard.press("Enter")
  await expect(page.getByText("Completed", { exact: true })).toBeVisible()

  await page.getByRole("link", { name: "See all runs of this workflow" }).focus()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/runs\?/)
  await page.getByRole("main").getByRole("listitem").getByRole("link").first().focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("heading", { name: `Run of ${workflow.name}` })).toBeVisible()
})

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

test("a version has the move that the arrow keys made just before it", async ({ page }) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  await nodeOf(page, "agent").focus()
  await page.keyboard.press("Enter")
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ControlOrMeta+s")
  await expect(page.getByText("Version saved")).toBeVisible()
  const response = await page.request.get(`/api/workflows/${workflow.id}/versions`)
  expect((await response.json())[0].nodes[1].position).toEqual({ x: 300, y: 20 })
})

test("many steps with the arrow keys are one move, also with a slow server", async ({ page }) => {
  const workflow = await openNewWorkflow(page, chain("start", "agent"))
  let saves = 0
  await page.route("**/nodes", async (route) => {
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
  await page.route("**/nodes", async (route) => {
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

test("a drag of the selection box saves all the nodes in one request", async ({ page }) => {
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
  expect(saves).toEqual([`/api/workflows/${workflow.id}/nodes`])
})

test("the version history takes the focus, and Escape gives it back", async ({ page }) => {
  await openNewWorkflow(page, chain("start"))
  await page.getByRole("button", { name: "Save version" }).click()
  const toggle = page.getByRole("button", { name: "Version history", exact: true })
  await toggle.focus()
  await page.keyboard.press("Enter")
  const panel = page.getByRole("region", { name: "Version History" })
  await expect(panel).toBeFocused()

  const version = panel.getByRole("button", { expanded: false }).first()
  await version.focus()
  await page.keyboard.press("Enter")
  await panel.getByPlaceholder("Add tag...").focus()
  await page.keyboard.press("Escape")
  await expect(panel).toBeHidden()
  await expect(toggle).toBeFocused()
})

for (const how of ["an arrow key", "a drag"]) {
  test(`Undo while the server saves the move of ${how} does not undo the change before it`, async ({
    page,
  }) => {
    const workflow = await openNewWorkflow(page, chain("start", "agent"))
    await nodeOf(page, "start").click()
    await page.getByLabel("Label").fill("First")
    await nodeOf(page, "start").focus()
    await expect(page.getByText("Saved", { exact: true })).toBeVisible()
    await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled()

    let answer = () => {}
    const answered = new Promise<void>((resolve) => (answer = resolve))
    await page.route("**/nodes", async (route) => {
      await answered
      await route.continue()
    })
    const saving = page.waitForRequest("**/nodes")
    if (how === "a drag") {
      const box = (await nodeOf(page, "start").boundingBox())!
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width / 2, box.y + 200, { steps: 8 })
      await page.mouse.up()
    } else {
      await page.keyboard.press("ArrowDown")
    }
    await saving
    await page.keyboard.press("ControlOrMeta+z")
    await expect(page.getByRole("button", { name: "Undo" })).toBeDisabled()
    answer()

    // The next Undo and Redo are for the move only.
    const start = async () => (await savedWorkflow(page, workflow)).nodes[0]
    await expect(page.getByRole("button", { name: "Undo" })).toBeEnabled()
    const { y } = (await start()).position
    expect(y).toBeGreaterThan(0)
    await page.keyboard.press("ControlOrMeta+z")
    await expect.poll(async () => (await start()).position.y).toBe(0)
    expect((await start()).data.label).toBe("First")
    await expect(page.getByRole("button", { name: "Redo" })).toBeEnabled()
    await page.keyboard.press("ControlOrMeta+Shift+z")
    await expect.poll(async () => (await start()).position.y).toBe(y)
  })
}

test("the focus goes back to Run when the user closes a run that still works", async ({ page }) => {
  await openNewWorkflow(page, {
    ...chain("start", "agent", "end"),
    connections: [
      { id: "in", sourceId: "start", targetId: "agent" },
      { id: "out", sourceId: "agent", targetId: "end" },
    ],
  })
  await page.route("**/execute", () => {})
  await runWorkflow(page, "Hello")
  await page.getByRole("button", { name: "Close the run" }).focus()
  await page.keyboard.press("Enter")
  await expect(page.getByRole("region", { name: "Run" })).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Run", exact: true })).toBeFocused()
})
