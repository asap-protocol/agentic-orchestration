import { NextResponse } from "next/server"
import { z } from "zod"
import { parseBody } from "@/lib/api/parse-body"
import { withWorkspace } from "@/lib/api/with-workspace"
import { deleteWorkflowConnection, labelWorkflowConnection } from "@/lib/db/workflows"

const patchSchema = z.object({ label: z.string().trim().max(80) })

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; connectionId: string }> },
) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { body, error: bodyError } = await parseBody(request, patchSchema)
  if (bodyError) return bodyError

  const { id, connectionId } = await params
  try {
    return NextResponse.json(
      await labelWorkflowConnection(id, connectionId, body.label, workspace.id),
    )
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 })
  }
}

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
