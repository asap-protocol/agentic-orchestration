// @vitest-environment jsdom
import { act, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import useSWR from "swr"
import { useBuilderGraphMutations } from "@/components/builder/hooks/use-builder-graph-mutations"
import { useBuilderHistory } from "@/components/builder/hooks/use-builder-history"
import { inTurn, turnsSettled } from "@/components/builder/workflow-edits"
import {
  createWorkflow,
  deleteWorkflowItems,
  getWorkflow,
  moveWorkflowNodes,
  updateWorkflow,
} from "@/lib/db/workflows"
import { fetchJson } from "@/lib/fetch-json"
import type { Workflow, WorkflowNode, WorkflowVersion } from "@/lib/workflow-types"

vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: async () => null }))
vi.mock("sonner", () => ({
  toast: { success: vi.fn(() => 1), error: vi.fn(), dismiss: vi.fn() },
}))

const node = (id: string): WorkflowNode => ({
  id,
  type: "agent",
  position: { x: 0, y: 0 },
  data: { label: id },
})

/** The routes of a workflow. An answer takes some time, before and after the change. */
async function fakeFetch(url: string, init?: RequestInit) {
  const wait = () => new Promise((resolve) => setTimeout(resolve, 15))
  const body = JSON.parse(String(init?.body ?? "{}"))
  await wait()
  if (url.endsWith("/versions")) copies.push(ids())
  else if (url.endsWith("/nodes")) await moveWorkflowNodes(saved.id, body, "local")
  else if (url.endsWith("/delete-items")) await deleteWorkflowItems(saved.id, body, "local")
  else if (init) await updateWorkflow(saved.id, body)
  const text = JSON.stringify(await getWorkflow(saved.id))
  await wait()
  return new Response(text)
}

let saved: Workflow
/** The node ids of each version that the builder saved. */
let copies: string[][]
beforeEach(async () => {
  copies = []
  saved = await createWorkflow("local", {
    name: "Test",
    description: "",
    nodes: [node("a"), node("b"), node("c")],
    connections: [],
  })
  vi.stubGlobal("fetch", fakeFetch)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

const nothing = () => {}
async function openBuilder() {
  const { id } = saved
  const { result } = renderHook(() => {
    const { data: workflow } = useSWR<Workflow>(`/api/workflows/${id}`, fetchJson)
    const history = useBuilderHistory(id)
    const edits = useBuilderGraphMutations({
      ...history,
      workflowId: id,
      workflow,
      screenToFlowPosition: (position) => position,
      onAdded: nothing,
      onArranged: nothing,
      onDeleting: nothing,
      onUndo: history.handleUndo,
    })
    return { ...history, ...edits, workflow }
  })
  await waitFor(() => expect(result.current.workflow).toBeDefined())
  return result
}
const ids = () => saved.nodes.map(({ id }) => id)
const placeOf = (id: string) => saved.nodes.find((n) => n.id === id)?.position.x
const settle = () => act(turnsSettled)

describe("undo steps", () => {
  it("two quick changes are two steps", async () => {
    const builder = await openBuilder()
    act(() => {
      void builder.current.handleDelete(["a"])
      void builder.current.handleDelete(["b"])
    })
    await settle()
    expect(ids()).toEqual(["c"])

    await act(() => builder.current.handleUndo())
    expect(ids()).toEqual(["b", "c"])
  })

  it("a move during a delete is a step of its own", async () => {
    const builder = await openBuilder()
    act(() => void builder.current.handleDelete(["a"]))
    act(() => void builder.current.handleNodesMoved([{ id: "b", position: { x: 100, y: 0 } }]))
    await settle()
    expect([ids(), placeOf("b")]).toEqual([["b", "c"], 100])

    await act(() => builder.current.handleUndo())
    expect([ids(), placeOf("b")]).toEqual([["b", "c"], 0])
  })

  it("the Undo of a message never takes back a change that came after it", async () => {
    const builder = await openBuilder()
    // A user who clicks as soon as the message is there.
    vi.mocked(toast.success).mockImplementationOnce((_, options) => {
      ;(options?.action as { onClick: () => void } | undefined)?.onClick()
      return 1
    })
    act(() => void builder.current.handleDelete(["a"]))
    act(() => void builder.current.handleNodesMoved([{ id: "b", position: { x: 100, y: 0 } }]))
    await settle()
    await settle()
    expect([ids(), placeOf("b")]).toEqual([["b", "c"], 100])
  })

  it("a change takes the message with Undo away at once, not at its turn", async () => {
    const builder = await openBuilder()
    act(() => void builder.current.handleDelete(["a"]))
    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    vi.mocked(toast.dismiss).mockClear()
    act(() => void builder.current.handleNodesMoved([{ id: "b", position: { x: 100, y: 0 } }]))
    expect(toast.dismiss).toHaveBeenCalled()
    await settle()
  })

  it("a change during Undo does not bring back what Undo took away", async () => {
    const builder = await openBuilder()
    await act(() => builder.current.handleDelete(["a"]))
    act(() => {
      void builder.current.handleUndo()
      void builder.current.handleDelete(["b"])
    })
    await settle()
    expect(ids()).toEqual(["a", "c"])

    await act(() => builder.current.handleUndo())
    expect(ids()).toEqual(["a", "b", "c"])
  })

  it("a restore first saves a copy of a change that was on its way", async () => {
    const builder = await openBuilder()
    const { nodes, connections } = structuredClone(saved)
    const version = { name: "v1", nodes, connections } as WorkflowVersion
    act(() => {
      void builder.current.handleDelete(["a"])
      void builder.current.handleRestoreVersion(version, [version])
    })
    await settle()
    expect(ids()).toEqual(["a", "b", "c"])
    expect(copies).toEqual([["b", "c"]])
  })

  it("Undo of a restore gives back a change that was on its way", async () => {
    const version = {
      name: "v1",
      nodes: [node("old")],
      connections: [],
    } as unknown as WorkflowVersion
    const builder = await openBuilder()
    act(() => {
      void builder.current.handleDelete(["a"])
      void builder.current.handleRestoreVersion(version, [])
    })
    await settle()
    expect(ids()).toEqual(["old"])

    await act(() => builder.current.handleUndo())
    expect(ids()).toEqual(["b", "c"])
  })
  it("a move shows at once, and goes back without a step when the server refuses it", async () => {
    const builder = await openBuilder()
    const shownPlace = () => builder.current.workflow?.nodes[0].position.x
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) =>
      init?.method === "PATCH" ? new Response(null, { status: 500 }) : fakeFetch(url, init),
    )
    act(() => void builder.current.handleNodesMoved([{ id: "a", position: { x: 100, y: 0 } }]))
    expect(shownPlace()).toBe(100)
    await settle()
    expect(shownPlace()).toBe(0)
    expect(builder.current.canUndo).toBe(false)
  })

  it("a change waits for the workflow when the last read failed", async () => {
    const builder = await openBuilder()
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) =>
      init ? fakeFetch(url, init) : new Response(null, { status: 500 }),
    )
    await act(() => builder.current.handleDelete(["a"]))
    vi.stubGlobal("fetch", fakeFetch)
    await act(() => builder.current.handleDelete(["b"]))
    expect(ids()).toEqual(["c"])

    await act(() => builder.current.handleUndo())
    expect(ids()).toEqual(["b", "c"])
  })
  it("a move of a node that a change before it deletes says and saves nothing", async () => {
    const builder = await openBuilder()
    act(() => void builder.current.handleDelete(["a"]))
    act(() => void builder.current.handleNodesMoved([{ id: "a", position: { x: 100, y: 0 } }]))
    await settle()
    expect(toast.error).not.toHaveBeenCalled()

    await act(() => builder.current.handleUndo())
    expect(ids()).toEqual(["a", "b", "c"])
  })
  it("a second click on Restore is not a step of its own", async () => {
    const version = {
      name: "v1",
      nodes: [node("old")],
      connections: [],
    } as unknown as WorkflowVersion
    const builder = await openBuilder()
    act(() => {
      void builder.current.handleRestoreVersion(version, [])
      void builder.current.handleRestoreVersion(version, [])
    })
    await settle()
    expect(ids()).toEqual(["old"])

    await act(() => builder.current.handleUndo())
    expect(ids()).toEqual(["a", "b", "c"])
  })
  it("a change has a step when its answer does not arrive completely", async () => {
    const builder = await openBuilder()
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      const response = await fakeFetch(url, init)
      return init ? new Response("{") : response
    })
    await act(() => builder.current.handleDelete(["a"]))
    expect(ids()).toEqual(["b", "c"])

    await act(() => builder.current.handleUndo())
    expect(ids()).toEqual(["a", "b", "c"])
  })
  it("a move goes back when the server does not answer at all", async () => {
    const builder = await openBuilder()
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")))
    await act(() => builder.current.handleNodesMoved([{ id: "a", position: { x: 100, y: 0 } }]))
    expect(builder.current.workflow?.nodes[0].position.x).toBe(0)
  })
  it("a move with the arrow keys saves before a delete that follows it at once", async () => {
    const builder = await openBuilder()
    act(() => builder.current.handleNodesNudged([{ id: "a", position: { x: 100, y: 0 } }]))
    act(() => void builder.current.handleDelete(["a"]))
    await settle()
    expect(ids()).toEqual(["b", "c"])

    await act(() => builder.current.handleUndo())
    expect(placeOf("a")).toBe(100)
  })
  it("a move and a delete of 25 nodes are one request each", async () => {
    saved.nodes = Array.from({ length: 25 }, (_, i) => node(`n${i}`))
    const nodeIds = ids()
    const builder = await openBuilder()
    const writes = vi.fn()
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
      if (init) writes()
      return fakeFetch(url, init)
    })
    const position = { x: 100, y: 0 }
    await act(() => builder.current.handleNodesMoved(nodeIds.map((id) => ({ id, position }))))
    expect(saved.nodes.every((n) => n.position.x === 100)).toBe(true)
    expect(writes).toHaveBeenCalledTimes(1)

    await act(() => builder.current.handleDelete(nodeIds))
    expect(ids()).toEqual([])
    expect(writes).toHaveBeenCalledTimes(2)
  })
})

it("a turn starts after the one before it, also when that one fails", async () => {
  const log: string[] = []
  const first = inTurn(async () => {
    await new Promise((resolve) => setTimeout(resolve, 10))
    log.push("first")
    throw new Error("stop")
  })
  const second = inTurn(async () => log.push("second"))
  await expect(first).rejects.toThrow("stop")
  await second
  expect(log).toEqual(["first", "second"])
})
