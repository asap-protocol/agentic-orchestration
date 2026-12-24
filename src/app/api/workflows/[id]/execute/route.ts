import { type NextRequest, NextResponse } from "next/server"
import { z } from "zod"
import { parseBody } from "@/lib/api/parse-body"
import { withWorkspace } from "@/lib/api/with-workspace"
import { getWorkflow } from "@/lib/db/workflows"
import { WorkflowExecutor } from "@/lib/workflow-executor"
import { executionStore } from "@/lib/execution-store"
import type { WorkflowExecution } from "@/lib/workflow-types"

const runSchema = z.object({
  input: z.string(),
  correlation_id: z.string().min(1).max(128).optional(),
})

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const result = await withWorkspace()
  if (result.error) return result.error

  const { body, error: bodyError } = await parseBody(request, runSchema)
  if (bodyError) return bodyError
  const { input, correlation_id: correlationId } = body

  try {
    const { id } = await params
    const workflow = await getWorkflow(id, result.workspace.id)

    if (!workflow) {
      return NextResponse.json({ error: "Workflow not found" }, { status: 404 })
    }

    const saveProgress = (execution: WorkflowExecution) => {
      // Live progress for realtime subscribers. Terminal-status writes are
      // awaited below; in-flight running patches cannot clobber them.
      executionStore.updateExecution(execution.id, execution).catch(console.error)
    }
    const executor = new WorkflowExecutor(workflow, input, saveProgress, correlationId)

    await executionStore.addExecution(result.workspace.id, executor.getExecution())
    const execution = await executor.execute()
    await executionStore.updateExecution(execution.id, execution)

    return NextResponse.json(execution)
  } catch (error) {
    console.error(
      "Workflow execution error:",
      JSON.stringify({ correlation_id: correlationId }),
      error instanceof Error ? error.message : String(error),
    )
    return NextResponse.json({ error: "Failed to execute workflow" }, { status: 500 })
  }
}
