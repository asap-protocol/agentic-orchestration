import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { ToolsLibrary } from "@/components/tools-library"

export const metadata: Metadata = { title: "Tools" }

export default async function ToolsPage() {
  const session = await auth()
  if (!session) redirect("/login")
  return <ToolsLibrary />
}
