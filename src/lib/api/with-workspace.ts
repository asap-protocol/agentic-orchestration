import { NextResponse } from "next/server"
import { getCurrentWorkspace } from "@/lib/db/workspaces"

export type WorkspaceResult =
  | { workspace: NonNullable<Awaited<ReturnType<typeof getCurrentWorkspace>>>; error?: never }
  | { workspace?: never; error: NextResponse }

/**
 * Helper that gets the current workspace. Returns 401 if user is not authenticated
 * (getCurrentWorkspace returns null when there is no user), and 500 if the lookup fails.
 */
export async function withWorkspace(): Promise<WorkspaceResult> {
  let workspace: Awaited<ReturnType<typeof getCurrentWorkspace>>
  try {
    workspace = await getCurrentWorkspace()
  } catch (err) {
    console.error("Workspace lookup failed:", err instanceof Error ? err.message : String(err))
    return {
      error: NextResponse.json({ error: "Could not load your workspace" }, { status: 500 }),
    }
  }

  if (!workspace) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }

  return { workspace }
}
