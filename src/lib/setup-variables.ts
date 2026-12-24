/** What the app needs to use the database, and where the value comes from. */
export const SETUP_VARIABLES = [
  { name: "NEXT_PUBLIC_SUPABASE_URL", source: "The URL of the project" },
  { name: "NEXT_PUBLIC_SUPABASE_ANON_KEY", source: "The anon key" },
  { name: "SUPABASE_JWT_SECRET", source: "The JWT secret, which signs the requests of each user" },
  {
    name: "SUPABASE_SERVICE_ROLE_KEY",
    source: "The service_role key, which creates the user at the first sign-in. Keep it secret",
  },
]
