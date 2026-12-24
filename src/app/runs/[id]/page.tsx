import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { RunView } from "@/components/run-view"

export const metadata: Metadata = { title: "Run" }

export default async function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session) redirect("/login")
  return <RunView runId={(await params).id} />
}
