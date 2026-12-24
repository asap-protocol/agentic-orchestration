import { describe, it, expect, vi, beforeEach } from "vitest"
import type { WorkflowExecution } from "@/lib/workflow-types"

const { mockGetSupabase } = vi.hoisted(() => ({
  mockGetSupabase: vi.fn(),
}))

vi.mock("@/lib/supabase/server", () => ({
  getSupabaseServerClient: () => mockGetSupabase(),
}))

import { executionStore } from "@/lib/execution-store"

type WriteResult = { data: unknown; error: { message: string } | null }

function createMockChain(options: {
  selectData?: { steps?: Record<string, unknown> } | null
  writeError?: { message: string } | null
  readError?: { message: string; code?: string }
}) {
  const inFn = vi.fn()
  const updateFn = vi.fn()
  const chain: Record<string, unknown> = {}

  const writeResult = (): WriteResult => ({
    data: null,
    error: options.writeError ?? null,
  })

  Object.assign(chain, {
    select: () => chain,
    eq: () => chain,
    order: () => chain,
    single: () => Promise.resolve({ data: options.selectData ?? { steps: {} }, error: null }),
    maybeSingle: () =>
      Promise.resolve({ data: options.selectData ?? null, error: options.readError ?? null }),
    insert: () => chain,
    update: (...args: unknown[]) => {
      updateFn(...args)
      return chain
    },
    in: (...args: unknown[]) => {
      inFn(...args)
      return chain
    },
    delete: () => chain,
    then: (resolve: (value: WriteResult) => void) => resolve(writeResult()),
    catch: () => chain,
    finally: () => chain,
  })

  return { chain, inFn, updateFn }
}

function runningExecution(overrides: Partial<WorkflowExecution> = {}): WorkflowExecution {
  return {
    id: "exec-1",
    workflowId: "wf-1",
    status: "running",
    startedAt: new Date("2026-08-13T11:00:00.000Z"),
    context: { input: "hello", variables: {}, messages: [] },
    logs: [],
    ...overrides,
  }
}

describe("executionStore.updateExecution", () => {
  beforeEach(() => {
    mockGetSupabase.mockReset()
  })

  it("constrains running patches to non-terminal rows so a late write cannot clobber completed", async () => {
    const { chain, inFn, updateFn } = createMockChain({})
    mockGetSupabase.mockResolvedValue({ from: () => chain })

    await executionStore.updateExecution("exec-1", runningExecution())

    expect(updateFn).toHaveBeenCalled()
    expect(inFn).toHaveBeenCalledWith("status", ["running", "pending"])
  })

  it("constrains paused (pending) patches the same way as running", async () => {
    const { chain, inFn } = createMockChain({})
    mockGetSupabase.mockResolvedValue({ from: () => chain })

    await executionStore.updateExecution("exec-1", runningExecution({ status: "paused" }))

    expect(inFn).toHaveBeenCalledWith("status", ["running", "pending"])
  })

  it("does not constrain a completed patch, so the terminal snapshot can persist", async () => {
    const { chain, inFn, updateFn } = createMockChain({})
    mockGetSupabase.mockResolvedValue({ from: () => chain })

    await executionStore.updateExecution(
      "exec-1",
      runningExecution({
        status: "completed",
        completedAt: new Date("2026-08-13T11:01:00.000Z"),
        logs: [
          { id: "l1", nodeId: "end", timestamp: new Date(), type: "success", message: "done" },
        ],
      }),
    )

    expect(updateFn).toHaveBeenCalled()
    expect(inFn).not.toHaveBeenCalled()
  })

  it("throws when supabase returns an update error, including id and message", async () => {
    const { chain } = createMockChain({ writeError: { message: "rls denied" } })
    mockGetSupabase.mockResolvedValue({ from: () => chain })

    await expect(executionStore.updateExecution("exec-1", runningExecution())).rejects.toThrow(
      /exec-1.*rls denied/,
    )
  })
})

describe("ExecutionStore.getExecution", () => {
  const answerWith = (readError?: { message: string; code?: string }) =>
    mockGetSupabase.mockResolvedValue({ from: () => createMockChain({ readError }).chain })

  it("finds nothing for an id that no run has, also when it is not a UUID", async () => {
    answerWith()
    expect(await executionStore.getExecution("exec-1")).toBeUndefined()
    answerWith({ code: "22P02", message: "invalid input syntax for type uuid" })
    expect(await executionStore.getExecution("nope")).toBeUndefined()
  })

  it("does not say that a run is missing when the database does not answer", async () => {
    answerWith({ message: "connection refused" })
    await expect(executionStore.getExecution("exec-1")).rejects.toThrow(
      /exec-1.*connection refused/,
    )
  })
})

describe("the correlation id of a run", () => {
  it("goes into the steps and comes back from them", async () => {
    const insert = vi.fn(async (_row: { steps: unknown }) => ({ error: null }))
    mockGetSupabase.mockResolvedValue({ from: () => ({ insert }) })
    await executionStore.addExecution("ws-1", runningExecution({ correlationId: "trace-1" }))

    const { steps } = insert.mock.calls[0][0]
    expect(steps).toMatchObject({ correlationId: "trace-1" })

    const row = { id: "exec-1", workflow_id: "wf-1", status: "running", started_at: "2026-08-13" }
    const { chain } = createMockChain({ selectData: { ...row, steps } as never })
    mockGetSupabase.mockResolvedValue({ from: () => chain })
    expect((await executionStore.getExecution("exec-1"))?.correlationId).toBe("trace-1")
  })

  it("stays there after a later update", async () => {
    const { chain, updateFn } = createMockChain({
      selectData: { steps: { correlationId: "trace-1" } },
    })
    mockGetSupabase.mockResolvedValue({ from: () => chain })
    await executionStore.updateExecution("exec-1", runningExecution())
    expect(updateFn.mock.calls[0][0].steps).toMatchObject({ correlationId: "trace-1" })
  })
})

describe("executionStore.addExecution", () => {
  beforeEach(() => {
    mockGetSupabase.mockReset()
  })

  it("throws when supabase returns an insert error, including id and message", async () => {
    const { chain } = createMockChain({ writeError: { message: "duplicate key" } })
    mockGetSupabase.mockResolvedValue({ from: () => chain })

    await expect(executionStore.addExecution("ws-1", runningExecution())).rejects.toThrow(
      /exec-1.*duplicate key/,
    )
  })
})
