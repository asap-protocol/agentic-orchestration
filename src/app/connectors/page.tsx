import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { ConnectorRegistry } from "@/components/connector-registry"

export default async function ConnectorsPage() {
  const session = await auth()
  if (!session) redirect("/login")
  return <ConnectorRegistry />
}
