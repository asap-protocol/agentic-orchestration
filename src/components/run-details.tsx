"use client"

import { CheckCircle2, Copy, Loader2, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/ui/status-badge"
import { runSteps } from "@/lib/builder/run-state"
import { durationMs } from "@/lib/execution-duration"
import { cn } from "@/lib/utils"
import type {
  ExecutionLog,
  RunSummary,
  WorkflowExecution,
  WorkflowNode,
} from "@/lib/workflow-types"

/** Null while the run is not finished. */
export function formatRunDuration({ startedAt, completedAt }: RunSummary): string | null {
  const ms = durationMs(startedAt, completedAt)
  return ms === null ? null : `${(ms / 1000).toFixed(1)}s`
}

/** The state of a step. A step without a log works now. */
export function StepIcon({ last }: { last: ExecutionLog | undefined }) {
  const {
    icon: Icon,
    className,
    state,
  } = !last
    ? { icon: Loader2, className: "text-info animate-spin", state: "Running" }
    : last.type === "error"
      ? { icon: XCircle, className: "text-destructive-text", state: "Failed" }
      : { icon: CheckCircle2, className: "text-success", state: "Done" }
  return <Icon className={cn("mt-0.5 size-4 shrink-0", className)} aria-label={state} />
}

export function SimulatedStepsNotice({ logs }: { logs: ExecutionLog[] }) {
  if (!logs.some((log) => log.simulated)) return null
  return (
    <p className="bg-warning/12 text-warning rounded-lg p-3 text-sm">
      This run has simulated steps. They did no real work, so do not trust their result.
    </p>
  )
}

/** The status of a run, and its answer or the reason of its failure. */
export function RunResult({
  execution,
  error,
  labelOf,
  onOpenNode,
}: {
  execution: WorkflowExecution | null
  /** Why there is no complete run. */
  error?: string | null
  labelOf: (nodeId: string) => string | undefined
  /** Without it, there is no button to the step that failed. */
  onOpenNode?: (nodeId: string) => void
}) {
  const answer = execution?.context.messages.findLast(({ role }) => role === "assistant")?.content
  const currentLabel = execution?.currentNodeId && labelOf(execution.currentNodeId)
  const failure =
    error ?? (execution?.status === "failed" ? execution.logs.at(-1)?.message : undefined)

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex min-h-8 items-center gap-3" role="status">
        <StatusBadge status={execution?.status ?? "failed"} />
        {execution?.status === "running" && currentLabel && (
          <span className="truncate text-sm">{currentLabel}</span>
        )}
        {execution?.completedAt && (
          <span className="text-muted-foreground text-xs tabular-nums">
            {formatRunDuration(execution)}
          </span>
        )}
        {answer && execution?.status === "completed" && (
          <Button
            variant="ghost"
            size="sm"
            className="ml-auto"
            onClick={() =>
              navigator.clipboard.writeText(answer).then(
                () => toast.success("Result copied"),
                () => toast.error("Could not copy the result"),
              )
            }
          >
            <Copy />
            Copy
          </Button>
        )}
      </div>

      {failure ? (
        <div className="space-y-3">
          <p className="text-destructive-text text-sm break-words">{failure}</p>
          {onOpenNode && execution?.currentNodeId && currentLabel && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onOpenNode(execution.currentNodeId!)}
            >
              Open {currentLabel}
            </Button>
          )}
        </div>
      ) : execution?.status === "completed" ? (
        <p className="max-w-prose text-sm break-words whitespace-pre-wrap">
          {answer ?? "The run has no answer, because no agent worked in it."}
        </p>
      ) : null}
      {execution && <SimulatedStepsNotice logs={execution.logs} />}
    </div>
  )
}

interface RunTimelineProps {
  run: WorkflowExecution
  /** The nodes of the workflow now, for the names. */
  nodes: WorkflowNode[]
}

/** Each step of a run with all of its logs, from the first one to the last one. */
export function RunTimeline({ run, nodes }: RunTimelineProps) {
  return (
    <ol aria-label="Steps">
      {runSteps(run).map(({ nodeId, logs }, i) => {
        const last = logs.at(-1)
        return (
          <li key={i} className="group flex gap-3">
            <div className="flex flex-col items-center gap-1.5">
              <StepIcon last={last} />
              <span className="bg-border w-px flex-1 group-last:hidden" />
            </div>
            <div className="min-w-0 flex-1 space-y-1.5 pb-6">
              <p className="flex items-center gap-2 text-sm">
                <span className="truncate font-medium">
                  {nodes.find(({ id }) => id === nodeId)?.data.label ?? nodeId}
                </span>
                {last?.simulated && <StatusBadge status="simulated" />}
                {last?.duration !== undefined && (
                  <span className="text-muted-foreground ml-auto text-xs tabular-nums">
                    {(last.duration / 1000).toFixed(1)}s
                  </span>
                )}
              </p>
              {logs.map((log) => (
                <StepLog key={log.id} log={log} />
              ))}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function StepLog({ log: { type, message, data } }: { log: ExecutionLog }) {
  const answer = (data as { response?: unknown } | undefined)?.response
  return (
    <>
      <p
        className={cn(
          "text-sm break-words",
          type === "error" ? "text-destructive-text" : "text-muted-foreground",
        )}
      >
        {message}
      </p>
      {typeof answer === "string" ? (
        <p className="bg-muted rounded-md p-3 text-sm break-words whitespace-pre-wrap">{answer}</p>
      ) : data ? (
        <pre
          className="bg-muted overflow-x-auto rounded-md p-3 text-xs"
          // It scrolls, so the arrow keys must reach it.
          tabIndex={0}
          role="group"
          aria-label="Data"
        >
          {JSON.stringify(data, null, 2)}
        </pre>
      ) : null}
    </>
  )
}
