// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { useNodeDrafts } from "@/components/builder/hooks/use-node-drafts"
import type { ChangeWorkflow } from "@/components/builder/workflow-edits"
import type { Workflow } from "@/lib/workflow-types"

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

const workflow: Workflow = {
  id: "wf-1",
  name: "Test",
  description: "",
  nodes: [
    { id: "a", type: "agent", position: { x: 0, y: 0 }, data: { label: "A" } },
    { id: "b", type: "agent", position: { x: 9, y: 0 }, data: { label: "B" } },
  ],
  connections: [],
  version: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
}

const respond = (status: number) => async () => Response.json({ error: "down" }, { status })

describe("useNodeDrafts", () => {
  const editWorkflow = vi.fn<ChangeWorkflow>(async (change) => Boolean(await change(workflow)))
  const start = () => renderHook(() => useNodeDrafts("wf-1", editWorkflow))
  const sentLabels = () =>
    vi
      .mocked(fetch)
      .mock.calls.map(([url, init]) => [
        String(url).split("/").at(-1),
        JSON.parse(String(init?.body)).data.label,
      ])
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    vi.stubGlobal("fetch", vi.fn(respond(200)))
  })
  afterEach(() => vi.useRealTimers())

  it("saves once after a pause, with one undo step", async () => {
    const { result } = start()
    act(() => result.current.editNode("a", { label: "A1" }))
    await pass(300)
    act(() => result.current.editNode("a", { label: "A12" }))
    expect(result.current.draftStatus).toBe("saving")
    await pass(600)

    expect(sentLabels()).toEqual([["a", "A12"]])
    expect(editWorkflow).toHaveBeenCalledOnce()
    await expect(editWorkflow.mock.results[0].value).resolves.toBe(true)
    expect(result.current.drafts).toEqual({})
    expect(result.current.draftStatus).toBe("saved")
  })

  it("keeps the text when the save fails, and sends it again on request", async () => {
    vi.mocked(fetch).mockImplementation(respond(500))
    const { result } = start()
    act(() => result.current.editNode("a", { label: "A1" }))
    await pass(600)

    expect(result.current.drafts).toEqual({ a: { label: "A1" } })
    expect(result.current.draftStatus).toBe("failed")
    await expect(editWorkflow.mock.results[0].value).resolves.toBe(false)

    vi.mocked(fetch).mockImplementation(respond(200))
    await act(async () => expect(await result.current.flushDrafts()).toBe(true))
    expect(result.current.draftStatus).toBe("saved")
  })

  it("keeps the text when the server does not give the workflow", async () => {
    editWorkflow.mockResolvedValueOnce(false)
    const { result } = start()
    act(() => result.current.editNode("a", { label: "A1" }))
    await pass(600)

    expect(result.current.drafts).toEqual({ a: { label: "A1" } })
    expect(result.current.draftStatus).toBe("failed")
  })

  it("keeps the text that the user types during a save", async () => {
    const { result } = start()
    act(() => result.current.editNode("a", { label: "A1" }))
    act(() => {
      void result.current.flushDrafts()
      result.current.editNode("a", { label: "A12" })
      result.current.editNode("b", { label: "B1" })
    })
    await pass(600)

    expect(sentLabels().at(-2)).toEqual(["a", "A12"])
    expect(sentLabels().at(-1)).toEqual(["b", "B1"])
    expect(result.current.drafts).toEqual({})
  })

  it("saves when the user leaves the builder before the pause", async () => {
    const { result, unmount } = start()
    act(() => result.current.editNode("a", { label: "A1" }))
    unmount()
    await pass(0)

    expect(sentLabels()).toEqual([["a", "A1"]])
  })
})
