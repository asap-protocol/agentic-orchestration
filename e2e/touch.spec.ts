import { test, expect, type Page } from "@playwright/test"
import { NAV_PAGES } from "../src/components/nav-pages"
import { animationsEnded, chain, nodeOf, openNewWorkflow } from "./open-workflow"

/** The controls that a finger can miss: less than 44 px wide or high, also with their extra area. */
async function smallControls(page: Page) {
  await animationsEnded(page)
  return page.evaluate(() => {
    const selector =
      "button, input, textarea, summary, nav a, aside a, a[data-slot=button], li > a, [role=combobox], [role=menuitem], [role=option]"
    return [...document.querySelectorAll<HTMLElement>(selector)]
      .filter((control) => control.checkVisibility({ visibilityProperty: true }))
      .filter((control) => {
        const area = control.closest("label") ?? control
        area.scrollIntoView({ block: "center", inline: "center" })
        const { left, top, width, height } = area.getBoundingClientRect()
        if (width === 0 || (width >= 44 && height >= 44)) return false
        const [x, y] = [left + width / 2, top + height / 2]
        // The middle of each side of a square of 44 px.
        return [
          [x - 21, y],
          [x + 21, y],
          [x, y - 21],
          [x, y + 21],
        ].some(([px, py]) => !area.contains(document.elementFromPoint(px, py)))
      })
      .map((control) => {
        const { width, height } = control.getBoundingClientRect()
        const name = control.getAttribute("aria-label") ?? control.textContent
        return `${name} (${control.tagName}, ${Math.round(width)} x ${Math.round(height)})`
      })
  })
}

test.describe("Each control has 44 px for a finger", () => {
  test.use({ hasTouch: true, isMobile: true })

  const pages = NAV_PAGES.map(({ href }) => href).filter((href) => href !== "/builder")
  for (const path of [...pages, "/setup"]) {
    test(`${path} on a phone`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(path)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
      await page.waitForLoadState("networkidle")
      expect(await smallControls(page)).toEqual([])
    })
  }

  for (const [path, name] of [
    ["/runs", "Open menu"],
    ["/agents", "New Agent"],
    ["/registry", "View details"],
    ["/runs", "Search"],
  ]) {
    test(`the dialog of "${name}"`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto(path)
      await page.getByRole("button", { name }).first().click()
      await expect(page.getByRole("dialog")).toBeVisible()
      expect(await smallControls(page)).toEqual([])
    })
  }

  test("the builder on a tablet, with a selected node and its menu", async ({ page }) => {
    await page.setViewportSize({ width: 1180, height: 820 })
    await openNewWorkflow(page, {
      nodes: (["start", "agent", "end"] as const).map((type, i) => ({
        id: type,
        type,
        position: { x: i * 260, y: 0 },
        data: { label: type },
      })),
    })
    expect(await smallControls(page)).toEqual([])
    await nodeOf(page, "agent").tap()
    await expect(page.getByLabel("Label")).toBeVisible()
    expect(await smallControls(page)).toEqual([])
    await nodeOf(page, "agent").click({ button: "right" })
    await expect(page.getByRole("menuitem", { name: "Copy" })).toBeVisible()
    expect(await smallControls(page)).toEqual([])
  })
})

test.describe("A finger does what the user sees", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1180, height: 820 } })

  test("a tap on the end of the search field does not close the dialog", async ({ page }) => {
    await page.goto("/runs")
    await page.getByRole("button", { name: "Search" }).first().tap()
    const field = page.getByRole("dialog").getByRole("combobox")
    await animationsEnded(page)
    const { x, y, width, height } = (await field.boundingBox())!
    await page.touchscreen.tap(x + width - 4, y + height / 2)
    // A dialog that closes stays on the page until the end of its animation.
    await animationsEnded(page)
    await expect(field).toBeFocused()
  })

  test("a tap on a node selects it, and then shows the button that deletes it", async ({
    page,
  }) => {
    await openNewWorkflow(page, chain("start", "agent"))
    const agent = nodeOf(page, "agent")
    const remove = agent.getByRole("button", { name: "Delete node" })
    await expect(remove).toBeHidden()
    const { x, y, width } = (await agent.boundingBox())!
    await page.touchscreen.tap(x + width - 35, y + 20)
    await expect(agent).toHaveClass(/selected/)
    await expect(remove).toHaveCSS("opacity", "1")
    await remove.tap()
    await expect(page.getByText('Deleted "Writer"')).toBeVisible()
  })
})

test("a mouse has the same sizes as before", async ({ page }) => {
  await page.goto("/agents")
  const { height } = (await page.getByRole("button", { name: "New Agent" }).boundingBox())!
  expect(height).toBe(36)
})
