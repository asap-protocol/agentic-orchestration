import { NextResponse } from "next/server"
import { withWorkspace } from "@/lib/api/with-workspace"
import { connectors } from "@/lib/connectors"
import { getConnectedConnectorIds } from "@/lib/db/connections"

export async function GET() {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const connectedIds = await getConnectedConnectorIds(workspace.id)
  return NextResponse.json(
    connectors.map((connector) => ({
      ...connector,
      connected: connectedIds.includes(connector.id),
    })),
  )
}
