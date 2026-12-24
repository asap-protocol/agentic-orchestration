"use client"

import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import useSWR from "swr"
import {
  ChevronRight,
  Globe,
  LayoutTemplate,
  Loader2,
  type LucideIcon,
  Play,
  Plus,
} from "lucide-react"
import { PageFrame } from "@/components/page-frame"
import { RunRow } from "@/components/run-row"
import { Button } from "@/components/ui/button"
import { ErrorState } from "@/components/ui/error-state"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { fetchJson } from "@/lib/fetch-json"
import { useCreateWorkflow } from "@/lib/hooks/use-create-workflow"
import { NO_RUN } from "@/lib/hooks/use-saved-run"
import type { Workflow, WorkflowExecution } from "@/lib/workflow-types"

const SHOWN_WORKFLOWS = 3
const SHOWN_RUNS = 5

const timeAgo = (date: Date) => formatDistanceToNow(new Date(date), { addSuffix: true })

export function Home() {
  const workflowsRequest = useSWR<Workflow[], Error>("/api/workflows", fetchJson)
  const runsRequest = useSWR<WorkflowExecution[], Error>("/api/executions", fetchJson)
  const workflows = workflowsRequest.data
  const runs = runsRequest.data
  const error = (!workflows && workflowsRequest.error) || (!runs && runsRequest.error)

  return (
    <PageFrame
      title="Home"
      description="Build workflows of AI agents, run them, and see what each step did"
    >
      {error ? (
        <ErrorState
          title="Could not load your workflows"
          error={error}
          onRetry={() => {
            void workflowsRequest.mutate()
            void runsRequest.mutate()
          }}
        />
      ) : !workflows || !runs ? (
        <div className="space-y-3">
          {Array.from({ length: SHOWN_WORKFLOWS }, (_, i) => (
            <Skeleton key={i} className="h-[74px] w-full rounded-lg" />
          ))}
        </div>
      ) : workflows.length === 0 ? (
        <div className="max-w-2xl">
          <StartSomething />
        </div>
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
          <div className="min-w-0 space-y-8">
            <section className="space-y-3">
              <h2 className="font-semibold">Continue</h2>
              <ul className="space-y-3">
                {workflows.slice(0, SHOWN_WORKFLOWS).map((workflow) => (
                  <WorkflowRow
                    key={workflow.id}
                    workflow={workflow}
                    lastRun={runs.find(({ workflowId }) => workflowId === workflow.id)}
                  />
                ))}
              </ul>
            </section>
            {runs.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-semibold">Recent runs</h2>
                  <Link
                    href="/runs"
                    className="text-muted-foreground hover:text-foreground text-sm underline underline-offset-4"
                  >
                    See all runs
                  </Link>
                </div>
                <ul className="space-y-3">
                  {runs.slice(0, SHOWN_RUNS).map((run) => (
                    <RunRow
                      key={run.id}
                      run={run}
                      workflowName={
                        workflows.find(({ id }) => id === run.workflowId)?.name ??
                        "Deleted workflow"
                      }
                      startedAt={timeAgo(run.startedAt)}
                    />
                  ))}
                </ul>
              </section>
            )}
          </div>
          <StartSomething />
        </div>
      )}
    </PageFrame>
  )
}

function WorkflowRow({ workflow, lastRun }: { workflow: Workflow; lastRun?: WorkflowExecution }) {
  const builderHref = `/builder?workflow=${workflow.id}`
  return (
    <li className="bg-card flex items-center gap-4 rounded-lg border p-4">
      <Link
        href={builderHref}
        className="group focus-visible:ring-ring/40 min-w-0 flex-1 rounded-sm outline-none focus-visible:ring-2"
      >
        <span className="block truncate font-semibold underline-offset-4 group-hover:underline">
          {workflow.name}
        </span>
        <span className="text-muted-foreground block text-sm">
          Changed {timeAgo(workflow.updatedAt)}
        </span>
      </Link>
      {lastRun ? (
        <StatusBadge status={lastRun.status} />
      ) : (
        <span className="text-muted-foreground text-sm max-sm:hidden">No recent run</span>
      )}
      <Button variant="outline" size="sm" asChild>
        {/* Opens the run panel with the last message, so the user sees what goes out. */}
        <Link
          href={`${builderHref}&run=${lastRun?.id ?? NO_RUN}`}
          aria-label={`Run ${workflow.name}`}
        >
          <Play />
          Run
        </Link>
      </Button>
    </li>
  )
}

function StartSomething() {
  const { creatingFrom, createWorkflow } = useCreateWorkflow()
  const row =
    "hover:bg-accent focus-visible:ring-ring/40 flex w-full items-center gap-3 p-4 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset"
  return (
    <section className="space-y-3">
      <h2 className="font-semibold">Start something</h2>
      <ul className="bg-card divide-y overflow-hidden rounded-lg border">
        <li>
          <button
            type="button"
            className={row}
            onClick={() => createWorkflow("new", {})}
            disabled={creatingFrom !== null}
          >
            <StartText
              icon={creatingFrom ? Loader2 : Plus}
              isWorking={creatingFrom !== null}
              title="New workflow"
              text="Start with an empty canvas"
            />
          </button>
        </li>
        <li>
          <Link href="/templates" className={row}>
            <StartText
              icon={LayoutTemplate}
              title="Use a template"
              text="Copy a workflow that is ready to run"
            />
          </Link>
        </li>
        <li>
          <Link href="/registry" className={row}>
            <StartText
              icon={Globe}
              title="Find an agent"
              text="Search the agents of the ASAP Protocol network"
            />
          </Link>
        </li>
      </ul>
    </section>
  )
}

function StartText({
  icon: Icon,
  isWorking,
  title,
  text,
}: {
  icon: LucideIcon
  isWorking?: boolean
  title: string
  text: string
}) {
  return (
    <>
      <Icon
        className={`text-muted-foreground size-5 shrink-0 ${isWorking ? "animate-spin" : ""}`}
      />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="text-muted-foreground block text-sm">{text}</span>
      </span>
      <ChevronRight className="text-muted-foreground size-4 shrink-0" />
    </>
  )
}
