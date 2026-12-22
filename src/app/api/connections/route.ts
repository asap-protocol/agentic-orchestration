import { NextResponse } from "next/server"
import { z } from "zod"
import { parseBody } from "@/lib/api/parse-body"
import { withWorkspace } from "@/lib/api/with-workspace"
import { connectors } from "@/lib/connectors"
import { createConnection, deleteConnections } from "@/lib/db/connections"

const connectionSchema = z.object({
  connectorId: z.enum(
    connectors.filter((connector) => connector.authType === "api_key").map(({ id }) => id),
  ),
  name: z.string().trim().min(1).max(100),
  apiKey: z.string().trim().min(1).max(1_000),
})

export async function POST(request: Request) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { body, error: bodyError } = await parseBody(request, connectionSchema)
  if (bodyError) return bodyError

  await createConnection(workspace.id, body)
  return NextResponse.json({ success: true }, { status: 201 })
}

export async function DELETE(request: Request) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const connectorId = new URL(request.url).searchParams.get("connectorId")
  if (!connectorId) {
    return NextResponse.json(
      { error: "Missing connectorId. Expected ?connectorId=<id>" },
      { status: 400 },
    )
  }

  await deleteConnections(workspace.id, connectorId)
  return NextResponse.json({ success: true })
}
