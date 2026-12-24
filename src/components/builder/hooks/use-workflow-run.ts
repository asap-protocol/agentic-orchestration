"use client"

import { useRef, useState } from "react"
import { fetchJsonLines, jsonBody } from "@/lib/fetch-json"
import type { WorkflowExecution } from "@/lib/workflow-types"

/** The run panel and its last run. The message stays for the next run. */
export function useWorkflowRun({
  workflowId,
  prepareRun,
  isBlocked,
}: {
  workflowId: string
  /** Waits until the server has the last changes. Resolves to false when it does not have them. */
  prepareRun: () => Promise<boolean>
  /** The panel says why. */
  isBlocked: boolean
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState("")
  const [execution, setExecution] = useState<WorkflowExecution | null>(null)
  const [isRunning, setIsRunning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const messageRef = useRef<HTMLInputElement>(null)

  /** Without a message, asks for it. */
  const run = async () => {
    setIsOpen(true)
    if (isRunning || isBlocked) return
    if (!message.trim()) {
      messageRef.current?.focus()
      return
    }

    setIsRunning(true)
    setExecution(null)
    setError(null)
    try {
      if (!(await prepareRun())) {
        throw new Error("The workflow did not run, because your last changes are not saved.")
      }
      let last: WorkflowExecution | undefined
      const url = `/api/workflows/${workflowId}/execute`
      for await (const update of fetchJsonLines<WorkflowExecution>(
        url,
        jsonBody("POST", { input: message }),
      )) {
        last = update
        setExecution(update)
      }
      if (!last || last.status === "running") {
        throw new Error(
          "The connection closed before the end of the run. The run history can have the result.",
        )
      }
    } catch (runError) {
      setExecution((last) => last && { ...last, status: "failed" })
      setError((runError as Error).message)
    } finally {
      setIsRunning(false)
    }
  }

  return {
    isOpen,
    close: () => setIsOpen(false),
    message,
    setMessage,
    messageRef,
    execution,
    isRunning,
    error,
    run,
  }
}
