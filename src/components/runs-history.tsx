"use client"

import { format, isToday, isYesterday } from "date-fns"
import useSWR from "swr"
import { History } from "lucide-react"
import { FilterBar, FilterSelect, type ListFilter, useListFilter } from "@/components/filter-bar"
import { PageFrame } from "@/components/page-frame"
import { RunRow } from "@/components/run-row"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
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

function dayOf({ startedAt }: WorkflowExecution): string {
  const day = new Date(startedAt)
  if (isToday(day)) return "Today"
  return isYesterday(day) ? "Yesterday" : format(day, "EEEE, MMMM d, yyyy")
}

export function RunsHistory() {
  const runsRequest = useSWR<WorkflowExecution[], Error>("/api/executions", fetchJson)
  const workflowsRequest = useSWR<Workflow[], Error>("/api/workflows", fetchJson)
  const runs = runsRequest.data
  const workflows = workflowsRequest.data
  const error = (!runs && runsRequest.error) || (!workflows && workflowsRequest.error)

  const workflowFilter: ListFilter = {
    param: "workflowId",
    label: "Filter by workflow",
    options: [
      { value: "all", label: "All workflows" },
      ...(workflows ?? []).map(({ id, name }) => ({ value: id, label: name })),
    ],
  }
  const byStatus = useListFilter(STATUS_FILTER)
  const byWorkflow = useListFilter(workflowFilter)

  const nameOf = (workflowId: string) =>
    workflows?.find((workflow) => workflow.id === workflowId)?.name ?? "Deleted workflow"

  const filteredRuns = runs?.filter(
    ({ status, workflowId }) =>
      byStatus.matches(status, [nameOf(workflowId)]) &&
      byWorkflow.matches(workflowId, [nameOf(workflowId)]),
  )

  return (
    <PageFrame title="Runs" description="The last 100 runs of your workflows">
      <FilterBar
        filter={STATUS_FILTER}
        placeholder="Search by workflow name..."
        noun="run"
        count={workflows && filteredRuns?.length}
      >
        <FilterSelect filter={workflowFilter} />
      </FilterBar>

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
            runs?.length
              ? "Try adjusting your filters"
              : "Run a workflow in the builder to see it here."
          }
        />
      ) : (
        [...Map.groupBy(filteredRuns, dayOf)].map(([day, runsOfDay]) => (
          <section key={day} className="space-y-3">
            <h2 className="text-sm font-semibold">{day}</h2>
            <ul className="space-y-3">
              {runsOfDay.map((run) => (
                <RunRow
                  key={run.id}
                  run={run}
                  workflowName={nameOf(run.workflowId)}
                  startedAt={format(new Date(run.startedAt), "p")}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </PageFrame>
  )
}
