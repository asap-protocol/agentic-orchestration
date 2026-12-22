import { NextResponse } from "next/server"
import { z } from "zod"
import { parseBody } from "@/lib/api/parse-body"
import { withWorkspace } from "@/lib/api/with-workspace"
import { createMcpServer, getMcpServers } from "@/lib/db/mcp-servers"
import { listMcpTools } from "@/lib/mcp-client"

const serverSchema = z.object({
  name: z.string().trim().min(1).max(100),
  url: z.url({
    protocol: /^https?$/,
    error: (issue) => `expected an https:// address, got ${JSON.stringify(issue.input)}`,
  }),
})

export async function GET() {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  return NextResponse.json(await getMcpServers(workspace.id))
}

export async function POST(request: Request) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { body, error: bodyError } = await parseBody(request, serverSchema)
  if (bodyError) return bodyError

  const tools = await listMcpTools(body.url).catch((err: Error) => err)
  if (tools instanceof Error) {
    return NextResponse.json({ error: tools.message }, { status: 400 })
  }

  return NextResponse.json(await createMcpServer(workspace.id, { ...body, tools }), { status: 201 })
}
