import useSWR from "swr"
import { fetchJson, type RequestError } from "@/lib/fetch-json"
import type { WorkflowExecution } from "@/lib/workflow-types"

/** `?run=new` opens the run panel of the builder without a run. */
export const NO_RUN = "new"

/** A run from the history. While it is running, asks again every two seconds. */
export const useSavedRun = (runId: string | null) =>
  useSWR<WorkflowExecution, RequestError>(
    runId && `/api/executions/${encodeURIComponent(runId)}`,
    fetchJson,
    {
      refreshInterval: (run) => (run?.status === "running" ? 2000 : 0),
    },
  )
