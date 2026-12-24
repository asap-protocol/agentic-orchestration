import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { AgentsDashboard } from "@/components/agents-dashboard"

export const metadata: Metadata = { title: "Agents" }

export default async function AgentsPage() {
  const session = await auth()
  if (!session) redirect("/login")

  return <AgentsDashboard />
}
