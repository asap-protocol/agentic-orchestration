import { NextResponse } from "next/server"
import { z } from "zod"
import { parseBody } from "@/lib/api/parse-body"
import { withWorkspace } from "@/lib/api/with-workspace"
import { deleteWorkflowItems } from "@/lib/db/workflows"

const itemsSchema = z.object({
  nodeIds: z.array(z.string()),
  connectionIds: z.array(z.string()),
})

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { body: items, error: bodyError } = await parseBody(request, itemsSchema)
  if (bodyError) return bodyError

  const { id } = await params
  const workflow = await deleteWorkflowItems(id, items, workspace.id)
  if (!workflow) return NextResponse.json({ error: "Workflow not found" }, { status: 404 })
  return NextResponse.json(workflow)
}
