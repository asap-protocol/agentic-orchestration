import { cookies } from "next/headers"
import { NextResponse } from "next/server"
import {
  OAUTH_PKCE_COOKIE_NAME,
  getOAuthPkceCookieClearOptions,
  oauthManager,
} from "@/lib/oauth-manager"

function withClearedPkceCookie(response: NextResponse): NextResponse {
  response.cookies.set(OAUTH_PKCE_COOKIE_NAME, "", getOAuthPkceCookieClearOptions())
  return response
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get("code")
  const state = searchParams.get("state")
  const error = searchParams.get("error")

  if (error) {
    return withClearedPkceCookie(
      NextResponse.redirect(new URL(`/connectors?error=${encodeURIComponent(error)}`, request.url)),
    )
  }

  if (!code || !state) {
    return withClearedPkceCookie(
      NextResponse.redirect(new URL("/connectors?error=missing_parameters", request.url)),
    )
  }

  const cookieStore = await cookies()
  const pkceCookie = cookieStore.get(OAUTH_PKCE_COOKIE_NAME)?.value

  try {
    const oauthState = await oauthManager.verifyPkceCookie(pkceCookie, state)
    if (!oauthState) {
      throw new Error("Invalid OAuth state")
    }

    // No code here trades the sign-in code for a token yet, so nothing can be connected.
    throw new Error(`Sign-in with ${oauthState.connectorId} is not available yet`)
  } catch (err) {
    return withClearedPkceCookie(
      NextResponse.redirect(
        new URL(`/connectors?error=${encodeURIComponent((err as Error).message)}`, request.url),
      ),
    )
  }
}
