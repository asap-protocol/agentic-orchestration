"use client"

import type { Ref } from "react"
import { CheckCircle2, Copy, Loader2, Play, TriangleAlert, X, XCircle } from "lucide-react"
import Link from "next/link"
import { toast } from "sonner"
import { formatRunDuration, SimulatedStepsNotice } from "@/components/run-details"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { StatusBadge } from "@/components/ui/status-badge"
import type { WorkflowProblem } from "@/lib/builder/validate-workflow"
import { runSteps, type RunStep } from "@/lib/builder/run-state"
import type { WorkflowExecution, WorkflowNode } from "@/lib/workflow-types"

interface RunPanelProps {
  workflowId: string
  nodes: WorkflowNode[]
  message: string
  messageRef: Ref<HTMLInputElement>
  onMessageChange: (message: string) => void
  onRun: () => void
  onClose: () => void
  onOpenNode: (nodeId: string) => void
  execution: WorkflowExecution | null
  isRunning: boolean
  /** Why there is no complete run. */
  error: string | null
  /** What to look at before a run. */
  problems: WorkflowProblem[]
}

/** Docked at the bottom of the canvas: the message, then the result, then the steps. */
export function RunPanel({
  workflowId,
  nodes,
  message,
  messageRef,
  onMessageChange,
  onRun,
  onClose,
  onOpenNode,
  execution,
  isRunning,
  error,
  problems,
}: RunPanelProps) {
  const labelOf = (nodeId: string) => nodes.find(({ id }) => id === nodeId)?.data.label

  return (
    <section
      aria-label="Run"
      className="bg-card animate-in slide-in-from-bottom duration-slow flex max-h-1/2 shrink-0 flex-col border-t ease-out"
    >
      <form
        className="flex shrink-0 items-center gap-2 p-3"
        onSubmit={(event) => {
          event.preventDefault()
          onRun()
        }}
      >
        <Input
          ref={messageRef}
          autoFocus
          className="max-w-2xl"
          aria-label="Message"
          placeholder="Enter your message..."
          value={message}
          onChange={(event) => onMessageChange(event.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          disabled={isRunning || !message.trim() || problems.some(({ isBlocking }) => isBlocking)}
        >
          {isRunning ? <Loader2 className="animate-spin" /> : <Play />}
          <span className="max-sm:sr-only">{isRunning ? "Running..." : "Run workflow"}</span>
        </Button>
        <Link
          href={`/runs?workflowId=${workflowId}`}
          className="text-muted-foreground hover:text-foreground ml-auto text-xs underline underline-offset-4 max-md:hidden"
        >
          See all runs of this workflow
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="max-md:ml-auto"
          onClick={onClose}
          aria-label="Close the run"
        >
          <X />
        </Button>
      </form>

      {problems.length > 0 && (
        <ul
          aria-label="Before you run"
          className="max-h-24 shrink-0 space-y-1.5 overflow-y-auto border-t px-4 py-3 text-sm"
        >
          {problems.map(({ message: problem, nodeId }) => (
            <li key={`${nodeId}${problem}`} className="flex items-start gap-2">
              <TriangleAlert className="text-warning mt-0.5 size-4 shrink-0" />
              {nodeId ? (
                <button
                  type="button"
                  className="text-left underline underline-offset-4"
                  onClick={() => onOpenNode(nodeId)}
                >
                  {problem}
                </button>
              ) : (
                problem
              )}
            </li>
          ))}
        </ul>
      )}

      {(execution || error) && (
        <div className="grid h-64 min-h-0 content-start gap-6 overflow-y-auto border-t p-4 md:grid-cols-[1fr_22rem]">
          <RunResult
            execution={execution}
            error={error}
            labelOf={labelOf}
            onOpenNode={onOpenNode}
          />
          {execution && (
            <ol className="space-y-1" aria-label="Steps">
              {runSteps(execution).map((step, i) => (
                <li key={i}>
                  <StepButton
                    step={step}
                    label={labelOf(step.nodeId)}
                    onOpen={() => onOpenNode(step.nodeId)}
                  />
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </section>
  )
}

function RunResult({
  execution,
  error,
  labelOf,
  onOpenNode,
}: Pick<RunPanelProps, "execution" | "error" | "onOpenNode"> & {
  labelOf: (nodeId: string) => string | undefined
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
          {execution?.currentNodeId && currentLabel && (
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

function StepButton({
  step: { logs },
  label,
  onOpen,
}: {
  step: RunStep
  label: string | undefined
  onOpen: () => void
}) {
  const last = logs.at(-1)
  const {
    icon: Icon,
    className,
    state,
  } = !last
    ? { icon: Loader2, className: "text-info animate-spin", state: "Running" }
    : last.type === "error"
      ? { icon: XCircle, className: "text-destructive-text", state: "Failed" }
      : { icon: CheckCircle2, className: "text-success", state: "Done" }

  return (
    <button
      type="button"
      className="hover:bg-accent focus-visible:ring-ring/40 flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors outline-none focus-visible:ring-2"
      onClick={onOpen}
      disabled={!label}
    >
      <Icon className={`mt-0.5 size-4 shrink-0 ${className}`} aria-label={state} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-medium">{label ?? "Workflow"}</span>
          {last?.simulated && <StatusBadge status="simulated" />}
          {last?.duration !== undefined && (
            <span className="text-muted-foreground ml-auto text-xs tabular-nums">
              {(last.duration / 1000).toFixed(1)}s
            </span>
          )}
        </span>
        <span className="text-muted-foreground line-clamp-2 text-xs break-words">
          {last?.message}
        </span>
      </span>
    </button>
  )
}
