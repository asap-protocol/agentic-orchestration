import { NextResponse } from "next/server"
import { agentInputSchema } from "@/lib/agent-schema"
import { parseBody } from "@/lib/api/parse-body"
import { withWorkspace } from "@/lib/api/with-workspace"
import { createAgent, getAgents } from "@/lib/db/agents"

export async function GET() {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  return NextResponse.json(await getAgents(workspace.id))
}

export async function POST(req: Request) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { body, error: bodyError } = await parseBody(req, agentInputSchema)
  if (bodyError) return bodyError

  return NextResponse.json(await createAgent(workspace.id, body))
}
