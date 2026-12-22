"use client"

import { useState } from "react"
import { CheckCircle2, ChevronRight, Copy, Loader2, Pause, Play, XCircle } from "lucide-react"
import { SimulatedTag } from "@/components/simulated-tag"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { durationMs } from "@/lib/execution-duration"
import { cn } from "@/lib/utils"
import type { ExecutionLog, WorkflowExecution } from "@/lib/workflow-types"

const RUN_STATUS = {
  running: {
    label: "Running",
    icon: Loader2,
    className: "border-accent-foreground/20 bg-accent text-accent-foreground [&>svg]:animate-spin",
  },
  completed: {
    label: "Completed",
    icon: CheckCircle2,
    className: "border-primary/20 bg-primary/10 text-primary",
  },
  failed: {
    label: "Failed",
    icon: XCircle,
    className: "border-destructive/20 bg-destructive/10 text-destructive",
  },
  paused: {
    label: "Paused",
    icon: Pause,
    className: "border-accent-foreground/20 bg-accent text-accent-foreground",
  },
}

export function RunStatusBadge({ status }: { status: WorkflowExecution["status"] }) {
  const { label, icon: Icon, className } = RUN_STATUS[status]
  return (
    <Badge variant="outline" className={className}>
      <Icon />
      {label}
    </Badge>
  )
}

/** Null while the run is not finished. */
export function formatRunDuration({ startedAt, completedAt }: WorkflowExecution): string | null {
  const ms = durationMs(startedAt, completedAt)
  return ms === null ? null : `${(ms / 1000).toFixed(1)}s`
}

const LOG_ICONS: Record<ExecutionLog["type"], { icon: typeof Play; className: string }> = {
  success: { icon: CheckCircle2, className: "text-emerald-500" },
  error: { icon: XCircle, className: "text-rose-500" },
  info: { icon: ChevronRight, className: "text-primary" },
  "tool-call": { icon: Play, className: "text-accent-foreground" },
  "tool-result": { icon: CheckCircle2, className: "text-primary" },
}

interface RunLogsProps {
  logs: ExecutionLog[]
  currentNodeId?: string
  onSelectNode?: (nodeId: string) => void
}

export function RunLogs({ logs, currentNodeId, onSelectNode }: RunLogsProps) {
  return (
    <div className="space-y-2">
      {logs.some((log) => log.simulated) && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300">
          This run has simulated steps. They did no real work, so do not trust their result.
        </p>
      )}
      {logs.map((log) => {
        const { icon: Icon, className } = LOG_ICONS[log.type]
        return (
          <div
            key={log.id}
            className={cn(
              "border-border space-y-1 rounded-lg border p-3",
              onSelectNode && "hover:bg-accent/50 cursor-pointer transition-colors",
              currentNodeId === log.nodeId && "ring-primary ring-2",
            )}
            onClick={() => onSelectNode?.(log.nodeId)}
          >
            <div className="flex items-start gap-2">
              <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", className)} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{log.message}</p>
                <div className="text-muted-foreground mt-1 flex items-center gap-2 text-xs">
                  {log.simulated && <SimulatedTag />}
                  <span>{log.nodeId}</span>
                  {log.duration !== undefined && <span>• {log.duration}ms</span>}
                </div>
                {log.data ? <JsonViewer data={log.data} /> : null}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function JsonViewer({ data }: { data: unknown }) {
  const [copied, setCopied] = useState(false)
  const jsonStr = JSON.stringify(data, null, 2)
  const handleCopy = () => {
    navigator.clipboard.writeText(jsonStr)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="group relative mt-2">
      <Button
        variant="secondary"
        size="icon"
        className="absolute top-2 right-2 h-6 w-6 opacity-0 transition-opacity group-hover:opacity-100"
        onClick={(e) => {
          e.stopPropagation()
          handleCopy()
        }}
        title="Copy JSON"
      >
        {copied ? (
          <CheckCircle2 className="h-3 w-3 text-emerald-500" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
      </Button>
      <pre className="bg-muted text-foreground overflow-x-auto rounded p-2 text-xs">{jsonStr}</pre>
    </div>
  )
}
