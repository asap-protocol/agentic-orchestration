import { NextResponse } from "next/server"
import { agentUpdateSchema } from "@/lib/agent-schema"
import { parseBody } from "@/lib/api/parse-body"
import { withWorkspace } from "@/lib/api/with-workspace"
import { deleteAgent, getAgent, updateAgent } from "@/lib/db/agents"

type RouteContext = { params: Promise<{ id: string }> }

const agentNotFound = () => NextResponse.json({ error: "Agent not found" }, { status: 404 })

export async function GET(req: Request, { params }: RouteContext) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const agent = await getAgent(workspace.id, (await params).id)
  return agent ? NextResponse.json(agent) : agentNotFound()
}

export async function PATCH(req: Request, { params }: RouteContext) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { body, error: bodyError } = await parseBody(req, agentUpdateSchema)
  if (bodyError) return bodyError

  const agent = await updateAgent(workspace.id, (await params).id, body)
  return agent ? NextResponse.json(agent) : agentNotFound()
}

export async function DELETE(req: Request, { params }: RouteContext) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const deleted = await deleteAgent(workspace.id, (await params).id)
  return deleted ? NextResponse.json({ success: true }) : agentNotFound()
}
