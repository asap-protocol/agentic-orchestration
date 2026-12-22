import { NextResponse } from "next/server"
import { withWorkspace } from "@/lib/api/with-workspace"
import { deleteWorkflowConnection } from "@/lib/db/workflows"

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; connectionId: string }> },
) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { id, connectionId } = await params
  try {
    await deleteWorkflowConnection(id, connectionId, workspace.id)
    return NextResponse.json({ success: true })
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 })
  }
}
