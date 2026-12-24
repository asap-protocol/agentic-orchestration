import { test, expect } from "@playwright/test"

const server = {
  id: "docs",
  name: "Docs server",
  url: "https://docs.example.com/mcp",
  createdAt: "2026-01-15T12:00:00Z",
  tools: [
    {
      name: "search_docs",
      description: "Searches the documentation",
      inputSchema: { type: "object", properties: { query: {}, limit: {} } },
    },
  ],
}

test("a server shows its tools and the time of the last contact", async ({ page }) => {
  await page.route("**/api/mcp/servers", (route) => route.fulfill({ json: [server] }))
  await page.goto("/mcp")
  await expect(page.getByText("Workflows do not use these servers yet")).toBeVisible()
  await expect(page.getByText(/^Last contact: Jan 15, 2026/)).toBeVisible()

  await expect(page.getByText("search_docs")).toBeHidden()
  await page.getByText("1 tool", { exact: true }).click()
  await expect(page.getByText("search_docs")).toBeVisible()
  await expect(page.getByText("Inputs: query, limit")).toBeVisible()
})

test("Remove asks first, in a dialog of the app", async ({ page }) => {
  let servers = [server]
  await page.route("**/api/mcp/servers", (route) => route.fulfill({ json: servers }))
  await page.route("**/api/mcp/servers/docs", (route) => {
    servers = []
    return route.fulfill({ json: { success: true } })
  })
  await page.goto("/mcp")
  const dialog = page.getByRole("alertdialog", { name: "Remove Docs server?" })

  await page.getByRole("button", { name: "Remove Docs server" }).click()
  await expect(dialog).toBeVisible()
  // The title keeps the name while the dialog fades out.
  const titles = await page.evaluateHandle(() => {
    const seen = new Set<string | null>()
    new MutationObserver(() => {
      const title = document.querySelector('[role="alertdialog"] h2')
      if (title) seen.add(title.textContent)
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    })
    return seen
  })
  await dialog.getByRole("button", { name: "Cancel" }).click()
  await expect(page.getByRole("alertdialog")).toHaveCount(0)
  expect(await titles.evaluate((seen) => [...seen])).toEqual(["Remove Docs server?"])
  expect(servers).toHaveLength(1)

  await page.getByRole("button", { name: "Remove Docs server" }).click()
  await dialog.getByRole("button", { name: "Remove server" }).click()
  await expect(page.getByText("No MCP servers")).toBeVisible()
})
