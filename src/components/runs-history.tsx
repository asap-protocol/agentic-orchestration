"use client"

import { useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { format, formatDistanceToNow } from "date-fns"
import useSWR from "swr"
import { ChevronRight, History } from "lucide-react"
import { RunLogs, formatRunDuration } from "@/components/run-details"
import { FilterBar, type ListFilter, useListFilter } from "@/components/filter-bar"
import { PageFrame } from "@/components/page-frame"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { fetchJson } from "@/lib/fetch-json"
import type { Workflow, WorkflowExecution } from "@/lib/workflow-types"

const STATUS_FILTER: ListFilter = {
  param: "status",
  label: "Filter by status",
  options: [
    { value: "all", label: "All statuses" },
    { value: "completed", label: "Completed" },
    { value: "running", label: "Running" },
    { value: "failed", label: "Failed" },
    { value: "paused", label: "Paused" },
  ],
}

export function RunsHistory() {
  const onlyWorkflowId = useSearchParams().get("workflowId")
  const runsRequest = useSWR<WorkflowExecution[], Error>("/api/executions", fetchJson)
  const workflowsRequest = useSWR<Workflow[], Error>("/api/workflows", fetchJson)
  const { search, selected, matches } = useListFilter(STATUS_FILTER)
  const [selectedRun, setSelectedRun] = useState<WorkflowExecution | null>(null)

  const runs = runsRequest.data
  const workflows = workflowsRequest.data
  const error = (!runs && runsRequest.error) || (!workflows && workflowsRequest.error)

  const nameOf = (workflowId: string) =>
    workflows?.find((workflow) => workflow.id === workflowId)?.name ?? "Deleted workflow"

  const filteredRuns = runs?.filter(
    (run) =>
      (!onlyWorkflowId || run.workflowId === onlyWorkflowId) &&
      matches(run.status, [nameOf(run.workflowId)]),
  )

  return (
    <PageFrame
      title="Run History"
      description={
        onlyWorkflowId && workflows ? (
          <>
            The last runs of {nameOf(onlyWorkflowId)}.{" "}
            <Link href="/runs" className="text-foreground underline underline-offset-4">
              Show all workflows
            </Link>
          </>
        ) : (
          "The last 100 runs of your workflows, with their logs"
        )
      }
    >
      <FilterBar
        filter={STATUS_FILTER}
        placeholder="Search by workflow name..."
        noun="run"
        count={workflows && filteredRuns?.length}
      />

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
            <Skeleton key={i} className="h-[74px] w-full rounded-lg" />
          ))}
        </div>
      ) : filteredRuns.length === 0 ? (
        <EmptyState
          icon={History}
          title="No runs found"
          description={
            search || selected !== "all"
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
                className="bg-card hover:bg-accent focus-visible:border-ring focus-visible:ring-ring/40 flex w-full items-center gap-4 rounded-lg border p-4 text-left transition-colors outline-none focus-visible:ring-2"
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
                    <RunLogs
                      logs={selectedRun.logs}
                      nodes={workflows?.find(({ id }) => id === selectedRun.workflowId)?.nodes}
                    />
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
    </PageFrame>
  )
}
