/**
 * Rows kept in memory for local runs and tests without Supabase. In production this throws,
 * because a serverless process forgets its memory and shares it between users.
 *
 * `PLAYWRIGHT_E2E` uses bracket access so that `next build` does not inline it.
 */
export function assertMemoryAllowed(what: string): void {
  if (process.env.NODE_ENV === "production" && process.env["PLAYWRIGHT_E2E"] !== "1") {
    throw new Error(
      `Database connection is required for ${what} in production. Expected NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to be set.`,
    )
  }
}

/**
 * @example
 * const agentRows = createMemoryRows<Agent>("agents")
 * agentRows("workspace-1").push(agent)
 */
export function createMemoryRows<T>(what: string, seed: () => T[] = () => []) {
  const rowsByWorkspace = new Map<string, T[]>()
  return (workspaceId: string): T[] => {
    assertMemoryAllowed(what)
    let rows = rowsByWorkspace.get(workspaceId)
    if (!rows) {
      rows = seed()
      rowsByWorkspace.set(workspaceId, rows)
    }
    return rows
  }
}
