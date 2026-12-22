import type { SupabaseClient } from "@supabase/supabase-js"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import { createSupabaseUser } from "@/lib/supabase/admin"
import { getCurrentUser } from "@/lib/auth/actions"

export interface Workspace {
  id: string
  name: string
}

/** Local runs without Supabase only. */
const LOCAL_WORKSPACE: Workspace = {
  id: "00000000-0000-0000-0000-000000000000",
  name: "Local Workspace",
}

async function findWorkspace(supabase: SupabaseClient, userId: string): Promise<Workspace | null> {
  const { data, error } = await supabase
    .from("workspace_members")
    .select("workspace_id, workspaces(*)")
    .eq("user_id", userId)
    .order("created_at")
    .limit(1)
    .maybeSingle()

  if (error) throw new Error(`Failed to load the workspace of user ${userId}: ${error.message}`)
  return (data?.workspaces as unknown as Workspace | undefined) ?? null
}

/**
 * Workspace of the signed-in user. Creates it on the first visit.
 * Null only without a session. Never falls back to a workspace that other users share.
 */
export async function getCurrentWorkspace(): Promise<Workspace | null> {
  const user = await getCurrentUser()
  if (!user?.id) return null

  const supabase = await getSupabaseServerClient()
  if (!supabase) return LOCAL_WORKSPACE

  const existing = await findWorkspace(supabase, user.id)
  if (existing) return existing

  // The first page sends several requests at once. One creates the user, the others fail here
  // with a general database error and find the workspace that the first one made.
  const createError = await createSupabaseUser({
    id: user.id,
    name: user.name,
    image: user.image,
  }).catch((err: Error) => err)

  const created = await findWorkspace(supabase, user.id)
  if (created) return created
  throw (
    createError ??
    new Error(
      `User ${user.id} has no workspace. Expected the triggers in scripts/004_create_functions.sql to create one.`,
    )
  )
}
