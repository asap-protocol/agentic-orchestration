import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { formatRunDuration } from "@/components/run-details"
import { StatusBadge } from "@/components/ui/status-badge"
import type { WorkflowExecution } from "@/lib/workflow-types"

interface RunRowProps {
  run: WorkflowExecution
  workflowName: string
  /** The time of the start, as the list shows it. */
  startedAt: string
}

/** A run in a list. It opens the page of the run. */
export function RunRow({ run, workflowName, startedAt }: RunRowProps) {
  return (
    <li>
      <Link
        href={`/runs/${run.id}`}
        className="bg-card hover:bg-accent focus-visible:border-ring focus-visible:ring-ring/40 flex items-center gap-4 rounded-lg border p-4 transition-colors outline-none focus-visible:ring-2"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{workflowName}</span>
          <span className="text-muted-foreground block text-sm">{startedAt}</span>
        </span>
        <span className="text-muted-foreground text-sm tabular-nums">{formatRunDuration(run)}</span>
        <StatusBadge status={run.status} />
        <ChevronRight className="text-muted-foreground h-5 w-5 shrink-0 max-sm:hidden" />
      </Link>
    </li>
  )
}
