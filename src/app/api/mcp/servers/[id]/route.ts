import { NextResponse } from "next/server"
import { withWorkspace } from "@/lib/api/with-workspace"
import { deleteMcpServer } from "@/lib/db/mcp-servers"

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { id } = await params
  return (await deleteMcpServer(workspace.id, id))
    ? NextResponse.json({ success: true })
    : NextResponse.json({ error: `MCP server ${id} not found` }, { status: 404 })
}
