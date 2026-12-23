"use client"

import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { format, formatDistanceToNow } from "date-fns"
import useSWR from "swr"
import { ChevronRight, History, Search } from "lucide-react"
import { RunLogs, formatRunDuration } from "@/components/run-details"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { fetchJson } from "@/lib/fetch-json"
import type { Workflow, WorkflowExecution } from "@/lib/workflow-types"

export function RunsHistory() {
  const onlyWorkflowId = useSearchParams().get("workflowId")
  const runsRequest = useSWR<WorkflowExecution[], Error>("/api/executions", fetchJson)
  const workflowsRequest = useSWR<Workflow[], Error>("/api/workflows", fetchJson)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedRun, setSelectedRun] = useState<WorkflowExecution | null>(null)

  const runs = runsRequest.data
  const workflows = workflowsRequest.data
  const error = (!runs && runsRequest.error) || (!workflows && workflowsRequest.error)

  const nameOf = (workflowId: string) =>
    workflows?.find((workflow) => workflow.id === workflowId)?.name ?? "Deleted workflow"

  const filteredRuns = runs?.filter(
    (run) =>
      (!onlyWorkflowId || run.workflowId === onlyWorkflowId) &&
      (statusFilter === "all" || run.status === statusFilter) &&
      nameOf(run.workflowId).toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl leading-snug font-bold">Run History</h1>
        <p className="text-muted-foreground">
          {onlyWorkflowId && workflows ? (
            <>
              The last runs of {nameOf(onlyWorkflowId)}.{" "}
              <Link href="/runs" className="text-foreground underline underline-offset-4">
                Show all workflows
              </Link>
            </>
          ) : (
            "The last 100 runs of your workflows, with their logs"
          )}
        </p>
      </div>

      <div className="mb-6 flex items-center gap-4">
        <div className="relative max-w-md flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transform" />
          <Input
            placeholder="Search by workflow name..."
            aria-label="Search by workflow name"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="running">Running</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
            <SelectItem value="paused">Paused</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {error ? (
        <ErrorState
          title="Could not load the runs"
          error={error}
          onRetry={() => {
            void runsRequest.mutate()
            void workflowsRequest.mutate()
          }}
        />
      ) : !filteredRuns || !workflows ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-[74px] w-full rounded-xl" />
          ))}
        </div>
      ) : filteredRuns.length === 0 ? (
        <EmptyState
          icon={History}
          title="No runs found"
          description={
            search || statusFilter !== "all"
              ? "Try adjusting your filters"
              : "Run a workflow in the builder to see it here."
          }
        />
      ) : (
        <ul className="space-y-3">
          {filteredRuns.map((run) => (
            <li key={run.id}>
              <button
                type="button"
                className="border-border/80 bg-card hover:border-primary/50 hover:bg-muted/50 focus-visible:ring-ring/40 flex w-full items-center gap-4 rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-2"
                onClick={() => setSelectedRun(run)}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{nameOf(run.workflowId)}</span>
                  <span className="text-muted-foreground block text-sm">
                    {formatDistanceToNow(new Date(run.startedAt), { addSuffix: true })}
                  </span>
                </span>
                <span className="text-muted-foreground text-sm tabular-nums">
                  {formatRunDuration(run)}
                </span>
                <StatusBadge status={run.status} />
                <ChevronRight className="text-muted-foreground h-5 w-5 shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!selectedRun} onOpenChange={(open) => !open && setSelectedRun(null)}>
        <DialogContent className="max-h-[80vh] max-w-2xl" aria-describedby={undefined}>
          {selectedRun && (
            <>
              <DialogHeader>
                <DialogTitle>Run of {nameOf(selectedRun.workflowId)}</DialogTitle>
              </DialogHeader>
              <ScrollArea className="max-h-[60vh]">
                <div className="space-y-6">
                  <dl className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <dt className="text-muted-foreground mb-1">Status</dt>
                      <dd>
                        <StatusBadge status={selectedRun.status} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground mb-1">Started</dt>
                      <dd>{format(new Date(selectedRun.startedAt), "PPp")}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground mb-1">Duration</dt>
                      <dd>{formatRunDuration(selectedRun) ?? "Not finished"}</dd>
                    </div>
                  </dl>

                  <section>
                    <h3 className="mb-3 font-semibold">Messages</h3>
                    <div className="space-y-2">
                      {selectedRun.context.messages.map((message, i) => (
                        <div key={i} className="bg-muted rounded-lg p-3">
                          <p className="text-muted-foreground mb-1 text-xs capitalize">
                            {message.role}
                          </p>
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section>
                    <h3 className="mb-3 font-semibold">Log</h3>
                    <RunLogs logs={selectedRun.logs} />
                  </section>
                </div>
              </ScrollArea>
              <Button variant="outline" asChild>
                <Link href={`/builder?workflow=${selectedRun.workflowId}`}>Open the workflow</Link>
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
