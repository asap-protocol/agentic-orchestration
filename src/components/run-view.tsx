"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { format } from "date-fns"
import useSWR from "swr"
import { FileQuestion, Loader2, RotateCcw, Workflow as WorkflowIcon } from "lucide-react"
import { toast } from "sonner"
import { PageFrame } from "@/components/page-frame"
import { RunResult, RunTimeline } from "@/components/run-details"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { fetchJson, fetchJsonLines, jsonBody, type RequestError } from "@/lib/fetch-json"
import { useSavedRun } from "@/lib/hooks/use-saved-run"
import type { Workflow, WorkflowExecution } from "@/lib/workflow-types"

/** The page of one run: the input, the result and a time line of the steps. */
export function RunView({ runId }: { runId: string }) {
  const { data: run, error: runError, mutate: reloadRun } = useSavedRun(runId)
  const {
    data: workflow,
    error: workflowError,
    mutate: reloadWorkflow,
  } = useSWR<Workflow, RequestError>(run && `/api/workflows/${run.workflowId}`, fetchJson)
  const isDeleted = workflowError?.status === 404

  if (runError?.status === 404) {
    return (
      <EmptyState
        isPage
        icon={FileQuestion}
        title="This run does not exist"
        description="The address is wrong, or the workflow was deleted with its runs."
        actionLabel="See all runs"
        actionHref="/runs"
      />
    )
  }
  if ((runError && !run) || (workflowError && !isDeleted && !workflow)) {
    return (
      <ErrorState
        isPage
        title="Could not load the run"
        error={runError ?? workflowError!}
        onRetry={() => {
          void reloadRun()
          void reloadWorkflow()
        }}
      />
    )
  }
  if (!run || (!workflow && !isDeleted)) {
    return (
      <PageFrame title="Run" description="Loading the run">
        <Skeleton className="h-64 w-full" />
      </PageFrame>
    )
  }

  const nodes = workflow?.nodes ?? []
  return (
    <PageFrame
      title={`Run of ${workflow?.name ?? "a deleted workflow"}`}
      description={format(new Date(run.startedAt), "PPPp")}
      actions={workflow && <RunActions run={run} />}
    >
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="min-w-0 space-y-8">
          <section className="space-y-3">
            <h2 className="font-semibold">Input</h2>
            <p className="bg-muted max-w-prose rounded-md p-3 text-sm break-words whitespace-pre-wrap">
              {run.context.input}
            </p>
          </section>
          <section className="space-y-3">
            <h2 className="font-semibold">Result</h2>
            <RunResult
              execution={run}
              labelOf={(nodeId) => nodes.find(({ id }) => id === nodeId)?.data.label}
            />
          </section>
        </div>
        <section className="min-w-0 space-y-3">
          <h2 className="font-semibold">Steps</h2>
          <RunTimeline run={run} nodes={nodes} />
        </section>
      </div>
    </PageFrame>
  )
}

function RunActions({ run }: { run: WorkflowExecution }) {
  const router = useRouter()
  const [isStarting, setIsStarting] = useState(false)

  const runAgain = async () => {
    setIsStarting(true)
    try {
      let isOpen = false
      const updates = fetchJsonLines<WorkflowExecution>(
        `/api/workflows/${run.workflowId}/execute`,
        jsonBody("POST", { input: run.context.input }),
      )
      // Reads to the end, so the connection stays open while the new run works.
      for await (const { id } of updates) {
        if (!isOpen) router.push(`/runs/${id}`)
        isOpen = true
      }
      if (!isOpen) throw new Error("The server closed the connection.")
    } catch (error) {
      toast.error("Could not run again", { description: (error as Error).message })
    } finally {
      setIsStarting(false)
    }
  }

  return (
    <>
      <Button variant="outline" asChild>
        <Link href={`/builder?workflow=${run.workflowId}&run=${run.id}`}>
          <WorkflowIcon />
          Open in builder
        </Link>
      </Button>
      <Button onClick={runAgain} disabled={isStarting}>
        {isStarting ? <Loader2 className="animate-spin" /> : <RotateCcw />}
        Run again
      </Button>
    </>
  )
}
