import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { SignupClient } from "./signup-client"

export const metadata: Metadata = { title: "Create account" }

export default async function SignupPage() {
  const session = await auth()
  if (session) redirect("/")

  return <SignupClient />
}
