import { createMCPClient } from "@ai-sdk/mcp"
import type { MCPTool } from "@/lib/mcp-types"
import { assertPublicUrl } from "@/lib/public-url"

const TIMEOUT_MS = 10_000

/** Connects to an MCP server over HTTP and reads its tools. Throws with a reason a user can act on. */
export async function listMcpTools(url: string): Promise<MCPTool[]> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS)
  // The messages of the MCP package can quote the page of the other server, so they stay here.
  let reason = `${url} did not answer like an MCP server`

  const guardedFetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    await assertPublicUrl(new URL(input instanceof Request ? input.url : input)).catch((err) => {
      reason = err.message
      throw err
    })
    const signals = init?.signal ? [init.signal, timeout] : [timeout]
    const res = await fetch(input, { ...init, signal: AbortSignal.any(signals) }).catch((err) => {
      reason = `Could not reach ${url}. Check the address`
      throw err
    })
    if (!res.ok && init?.method === "POST") reason = `${url} answered with status ${res.status}`
    return res
  }

  const readTools = async () => {
    const client = await createMCPClient({ transport: { type: "http", url, fetch: guardedFetch } })
    try {
      const tools: MCPTool[] = []
      let cursor: string | undefined
      do {
        const page = await client.listTools({ params: { cursor } })
        for (const { name, description = "", inputSchema } of page.tools) {
          tools.push({ name, description, inputSchema })
        }
        cursor = page.nextCursor
      } while (cursor)
      return tools
    } finally {
      await client.close()
    }
  }

  // A server can accept the request and then never answer it, so the wait needs its own limit.
  const timedOut = new Promise<never>((_, reject) => timeout.addEventListener("abort", reject))
  return Promise.race([readTools(), timedOut]).catch(() => {
    throw new Error(
      timeout.aborted ? `${url} did not answer in ${TIMEOUT_MS / 1000} seconds` : reason,
    )
  })
}
