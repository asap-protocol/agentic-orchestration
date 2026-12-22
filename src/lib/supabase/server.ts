import { createClient } from "@supabase/supabase-js"
import { auth } from "@/auth"
import { signSupabaseUserToken } from "./user-token"

// Request-scoped Supabase client. ALWAYS uses the anon key plus a token of the signed-in
// user, so Row Level Security is enforced. Never substitute the service-role key here: that
// would bypass RLS for every request. `./admin` is the only trusted path that uses it.
export async function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !anonKey) return null

  const userId = (await auth())?.user?.id

  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    ...(userId && { accessToken: async () => signSupabaseUserToken(userId) }),
  })
}
