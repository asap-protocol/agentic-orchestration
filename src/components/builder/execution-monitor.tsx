"use client"

import { useState } from "react"
import { Play, X, Clock, Loader2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RunLogs, RunStatusBadge, formatRunDuration } from "@/components/run-details"
import type { WorkflowExecution, ExecutionLog } from "@/lib/workflow-types"
import { ScrollArea } from "@/components/ui/scroll-area"
import { EmptyState } from "@/components/ui/empty-state"

interface ExecutionMonitorProps {
  workflowId: string
  isOpen: boolean
  onClose: () => void
  /** Waits until the server has the last changes. Resolves to false when it does not have them. */
  prepareRun: () => Promise<boolean>
  onNodeHighlight?: (nodeId: string | null) => void
  onExecutionPath?: (nodeIds: string[]) => void
}

export function ExecutionMonitor({
  workflowId,
  isOpen,
  onClose,
  prepareRun,
  onNodeHighlight,
  onExecutionPath,
}: ExecutionMonitorProps) {
  const [input, setInput] = useState("")
  const [execution, setExecution] = useState<WorkflowExecution | null>(null)
  const [isExecuting, setIsExecuting] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)

  const handleRun = async () => {
    if (!input.trim()) return

    setIsExecuting(true)
    setRunError(null)
    try {
      if (!(await prepareRun())) {
        setRunError("The workflow did not run, because your last changes are not saved.")
        return
      }
      const response = await fetch(`/api/workflows/${workflowId}/execute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input }),
      })

      const result = await response.json()
      if (!response.ok) {
        setExecution(null)
        setRunError(typeof result?.error === "string" ? result.error : "Workflow execution failed")
        onNodeHighlight?.(null)
        return
      }

      setExecution(result as WorkflowExecution)
      const pathNodeIds = Array.isArray(result?.logs)
        ? (result.logs as ExecutionLog[])
            .map((log) => log.nodeId)
            .filter((id: string | undefined): id is string => Boolean(id))
        : []
      if (onExecutionPath && pathNodeIds.length > 0) {
        onExecutionPath(pathNodeIds)
      } else {
        onNodeHighlight?.(null)
      }
    } catch (error) {
      setExecution(null)
      setRunError(error instanceof Error ? error.message : String(error))
      console.error("Execution error:", error instanceof Error ? error.message : String(error))
    } finally {
      setIsExecuting(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="bg-card/95 border-border absolute inset-y-0 right-0 z-50 flex w-96 flex-col border-l backdrop-blur-md">
      {/* Header */}
      <div className="border-border flex h-14 items-center justify-between border-b px-4">
        <h2 className="font-semibold">Execution Monitor</h2>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onClose}
          aria-label="Close execution monitor"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Input Section */}
      <div className="border-border space-y-3 border-b p-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Input Message</label>
          <Input
            placeholder="Enter your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !isExecuting && handleRun()}
          />
        </div>
        <Button className="w-full" onClick={handleRun} disabled={isExecuting || !input.trim()}>
          {isExecuting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Run Workflow
            </>
          )}
        </Button>
        {runError ? <p className="text-destructive text-sm">{runError}</p> : null}
        <Link
          href={`/runs?workflowId=${workflowId}`}
          className="text-muted-foreground hover:text-foreground block text-center text-xs underline underline-offset-4"
        >
          See all runs of this workflow
        </Link>
      </div>

      {/* Execution Results */}
      {execution && (
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Status Bar */}
          <div className="border-border space-y-2 border-b p-4">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-sm">Status</span>
              <RunStatusBadge status={execution.status} />
            </div>
            <div className="text-muted-foreground flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatRunDuration(execution) ?? "In progress..."}
              </div>
              <div>{execution.logs.length} logs</div>
            </div>
          </div>

          {/* Logs */}
          <ScrollArea className="flex-1">
            <div className="p-4">
              <RunLogs
                logs={execution.logs}
                currentNodeId={execution.currentNodeId}
                onSelectNode={onNodeHighlight}
              />
            </div>
          </ScrollArea>
        </div>
      )}

      {!execution && !isExecuting && (
        <div className="flex flex-1 items-center justify-center p-6">
          <EmptyState
            icon={Play}
            title="Ready to run"
            description="Enter a message above and click Run to start the workflow."
          />
        </div>
      )}
    </div>
  )
}
