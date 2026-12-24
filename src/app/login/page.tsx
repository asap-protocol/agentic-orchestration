import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { LoginClient } from "./login-client"

export const metadata: Metadata = { title: "Sign in" }

export default async function LoginPage() {
  const session = await auth()
  if (session) redirect("/")

  return <LoginClient />
}
