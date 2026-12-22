import { createHmac } from "node:crypto"

const TOKEN_SECONDS = 300

/** Token that makes `auth.uid()` in the row level security policies return this user. */
export function signSupabaseUserToken(userId: string): string {
  const secret = process.env.SUPABASE_JWT_SECRET
  if (!secret) {
    throw new Error(
      "SUPABASE_JWT_SECRET is not set. Expected the JWT secret of the Supabase project in NEXT_PUBLIC_SUPABASE_URL.",
    )
  }
  const issuedAt = Math.floor(Date.now() / 1000)
  const encode = (part: object) => Buffer.from(JSON.stringify(part)).toString("base64url")
  const unsigned = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({
    sub: userId,
    role: "authenticated",
    aud: "authenticated",
    iat: issuedAt,
    exp: issuedAt + TOKEN_SECONDS,
  })}`
  return `${unsigned}.${createHmac("sha256", secret).update(unsigned).digest("base64url")}`
}
