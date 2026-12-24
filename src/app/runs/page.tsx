import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { RunsHistory } from "@/components/runs-history"

export const metadata: Metadata = { title: "Runs" }

export default async function RunsPage() {
  const session = await auth()
  if (!session) redirect("/login")
  return <RunsHistory />
}
