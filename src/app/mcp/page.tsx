import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { MCPManager } from "@/components/mcp-manager"

export const metadata: Metadata = { title: "MCP servers" }

export default async function MCPPage() {
  const session = await auth()
  if (!session) redirect("/login")
  return <MCPManager />
}
