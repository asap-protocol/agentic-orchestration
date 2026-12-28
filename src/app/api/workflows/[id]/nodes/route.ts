import { NextResponse } from "next/server"
import { z } from "zod"
import { parseBody } from "@/lib/api/parse-body"
import { withWorkspace } from "@/lib/api/with-workspace"
import { addWorkflowNode, moveWorkflowNodes } from "@/lib/db/workflows"

const placesSchema = z.array(
  z.object({ id: z.string(), position: z.object({ x: z.number(), y: z.number() }) }),
)

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const result = await withWorkspace()
  if (result.error) return result.error

  const { id } = await params
  const nodeData = await request.json()

  try {
    const workflow = await addWorkflowNode(id, nodeData, result.workspace.id)
    const newNode = workflow.nodes[workflow.nodes.length - 1]
    return NextResponse.json(newNode)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Database Error"
    const status = message.includes("not found") ? 404 : 500
    console.error("[Node Addition Error]:", message)
    return NextResponse.json({ error: message }, { status })
  }
}

/** Moves nodes. A node that is not in the workflow any more is not an error. */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { workspace, error } = await withWorkspace()
  if (error) return error

  const { body: places, error: bodyError } = await parseBody(request, placesSchema)
  if (bodyError) return bodyError

  const { id } = await params
  const workflow = await moveWorkflowNodes(id, places, workspace.id)
  if (!workflow) return NextResponse.json({ error: "Workflow not found" }, { status: 404 })
  return NextResponse.json(workflow)
}
