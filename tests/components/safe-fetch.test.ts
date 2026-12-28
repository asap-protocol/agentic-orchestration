import { afterEach, describe, expect, it, vi } from "vitest"
import { toast } from "sonner"
import { safeFetch } from "@/components/builder/safe-fetch"

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }))

describe("safeFetch", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it("names the failed action and the reason", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(Response.json({ error: "Workflow not found" }, { status: 404 }))
        .mockRejectedValueOnce(new TypeError("Failed to fetch")),
    )

    expect((await safeFetch("Could not add the node", "/a")).ok).toBe(false)
    expect(toast.error).toHaveBeenLastCalledWith("Could not add the node", {
      description: "Workflow not found",
    })
    expect((await safeFetch("Could not add the node", "/b")).ok).toBe(false)
    expect(toast.error).toHaveBeenLastCalledWith("Could not add the node", {
      description: expect.stringContaining("Could not reach the server"),
    })
  })
})
