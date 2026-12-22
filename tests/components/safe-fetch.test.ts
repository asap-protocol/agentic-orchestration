import { afterEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import { safeFetch } from "@/components/builder/safe-fetch"

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

describe("safeFetch", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it("sends the second request after the answer to the first", async () => {
    let answerFirst = () => {}
    const fetchMock = vi
      .fn()
      .mockReturnValueOnce(new Promise((resolve) => (answerFirst = () => resolve(new Response()))))
      .mockResolvedValue(new Response())
    vi.stubGlobal("fetch", fetchMock)

    const both = Promise.all([safeFetch("One", "/one"), safeFetch("Two", "/two")])
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce())
    answerFirst()
    await both
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(["/one", "/two"])
  })

  it("names the failed action and the reason, and lets the next request go", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ error: "Workflow not found" }, { status: 404 }))
        .mockRejectedValueOnce(new TypeError("Failed to fetch"))
        .mockResolvedValue(new Response()),
    )

    expect((await safeFetch("Could not add the node", "/a")).ok).toBe(false)
    expect(toast.error).toHaveBeenLastCalledWith("Could not add the node", {
      description: "Workflow not found",
    })
    expect((await safeFetch("Could not add the node", "/b")).ok).toBe(false)
    expect(toast.error).toHaveBeenLastCalledWith("Could not add the node", {
      description: expect.stringContaining("Could not reach the server"),
    })
    expect((await safeFetch("Could not add the node", "/c")).ok).toBe(true)
  })
})
