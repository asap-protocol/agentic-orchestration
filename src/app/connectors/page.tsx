import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { ConnectorRegistry } from "@/components/connector-registry"

export const metadata: Metadata = { title: "Connectors" }

export default async function ConnectorsPage() {
  const session = await auth()
  if (!session) redirect("/login")
  return <ConnectorRegistry />
}
