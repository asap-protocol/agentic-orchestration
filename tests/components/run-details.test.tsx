// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react"
import { expect, it } from "vitest"
import { RunTimeline } from "@/components/run-details"
import type { ExecutionLog, WorkflowExecution } from "@/lib/workflow-types"

const logOf = (nodeId: string, log: Partial<ExecutionLog>): ExecutionLog => ({
  id: crypto.randomUUID(),
  nodeId,
  timestamp: new Date(),
  type: "success",
  message: "",
  ...log,
})
const run: WorkflowExecution = {
  id: "run",
  workflowId: "wf",
  status: "failed",
  startedAt: new Date(),
  context: { input: "", variables: {}, messages: [] },
  logs: [
    logOf("agent", { type: "info", message: "Executing agent: Writer" }),
    logOf("agent", { message: "Done", data: { response: "Line 1\nLine 2" }, duration: 1500 }),
    logOf("mcp", { type: "info", message: "Not called.", simulated: true }),
    logOf("gone", { type: "error", message: "No branch matches", duration: 0 }),
  ],
}

it("shows each step with its logs, its answer and its state", () => {
  render(
    <RunTimeline
      run={run}
      nodes={[{ id: "agent", type: "agent", position: { x: 0, y: 0 }, data: { label: "Writer" } }]}
    />,
  )
  const [writer, mcp, gone, ...others] = screen.getAllByRole("listitem")
  expect(others).toEqual([])
  expect(within(writer).getByLabelText("Done")).toBeInTheDocument()
  expect(writer).toHaveTextContent("Writer1.5sExecuting agent: WriterDoneLine 1 Line 2")
  expect(mcp).toHaveTextContent("mcpSimulatedNot called.")
  expect(within(gone).getByLabelText("Failed")).toBeInTheDocument()
  expect(gone).toHaveTextContent("gone0.0sNo branch matches")
})
