// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { expect, it } from "vitest"
import { RunLogs } from "@/components/run-details"

it("shows no loose zero for a step that took less than a millisecond", () => {
  render(
    <RunLogs
      logs={[
        {
          id: "log",
          nodeId: "condition-1",
          timestamp: new Date(),
          type: "success",
          message: "Condition evaluated to: true",
          duration: 0,
        },
      ]}
    />,
  )
  expect(screen.queryByText("0")).toBeNull()
  expect(screen.getByText("condition-1").parentElement).toHaveTextContent(/^condition-1• 0ms$/)
})
