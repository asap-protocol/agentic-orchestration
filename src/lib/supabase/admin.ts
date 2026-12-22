import { createClient } from "@supabase/supabase-js"

/**
 * Creates the Supabase user of a GitHub account. Database triggers then create the profile
 * and the workspace. This is the only place that uses the service role key, which skips
 * row level security. Do not read or write user data with it.
 */
export async function createSupabaseUser(user: {
  id: string
  name?: string | null
  image?: string | null
}): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !serviceRoleKey) {
    throw new Error(
      `Cannot create Supabase user ${user.id}: expected NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to be set.`,
    )
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const { error } = await admin.auth.admin.createUser({
    id: user.id,
    // GitHub does not always share an email, and `profiles.email` must be unique.
    email: `${user.id}@users.noreply.github.com`,
    email_confirm: true,
    user_metadata: { full_name: user.name, avatar_url: user.image },
  })

  if (error) throw new Error(`Failed to create Supabase user ${user.id}: ${error.message}`)
}
