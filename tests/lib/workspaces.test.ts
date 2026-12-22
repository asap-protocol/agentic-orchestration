import { beforeEach, describe, expect, it, vi } from "vitest"

const { userMock, clientMock, createUserMock } = vi.hoisted(() => ({
  userMock: vi.fn(),
  clientMock: vi.fn(),
  createUserMock: vi.fn(),
}))
vi.mock("@/lib/auth/actions", () => ({ getCurrentUser: () => userMock() }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: () => clientMock() }))
vi.mock("@/lib/supabase/admin", () => ({ createSupabaseUser: createUserMock }))

import { withWorkspace } from "@/lib/api/with-workspace"
import { getCurrentWorkspace } from "@/lib/db/workspaces"

type Lookup = { data: unknown; error: { message: string } | null }

/** Supabase client whose workspace lookup gives these results, one per call. */
function supabaseWith(...results: Lookup[]) {
  const query: Record<string, unknown> = {}
  for (const step of ["from", "select", "eq", "order", "limit"]) query[step] = () => query
  query.maybeSingle = async () => results.shift()
  return query
}

const alice = { id: "alice", name: "Alice", image: null }
const none: Lookup = { data: null, error: null }
const found: Lookup = {
  data: { workspaces: { id: "ws-alice", name: "My Workspace" } },
  error: null,
}

describe("getCurrentWorkspace", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    userMock.mockResolvedValue(alice)
    createUserMock.mockResolvedValue(undefined)
  })

  it("is null without a session, also when Supabase is not configured", async () => {
    userMock.mockResolvedValue(null)
    clientMock.mockResolvedValue(null)
    expect(await getCurrentWorkspace()).toBeNull()
  })

  it("returns the workspace of the user", async () => {
    clientMock.mockResolvedValue(supabaseWith(found))
    expect((await getCurrentWorkspace())?.id).toBe("ws-alice")
    expect(createUserMock).not.toHaveBeenCalled()
  })

  it("creates the user on the first visit", async () => {
    clientMock.mockResolvedValue(supabaseWith(none, found))
    expect((await getCurrentWorkspace())?.id).toBe("ws-alice")
    expect(createUserMock).toHaveBeenCalledWith(alice)
  })

  it("finds the workspace that a request at the same moment created", async () => {
    createUserMock.mockRejectedValue(new Error("Database error creating new user"))
    clientMock.mockResolvedValue(supabaseWith(none, found))
    expect((await getCurrentWorkspace())?.id).toBe("ws-alice")

    clientMock.mockResolvedValue(supabaseWith(none, none))
    await expect(getCurrentWorkspace()).rejects.toThrow("Database error creating new user")
  })

  it("never falls back to a shared workspace", async () => {
    clientMock.mockResolvedValue(supabaseWith(none, none))
    await expect(getCurrentWorkspace()).rejects.toThrow(/alice has no workspace/)
  })

  it("answers 500 when the lookup fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    clientMock.mockResolvedValue(supabaseWith({ data: null, error: { message: "timeout" } }))
    expect((await withWorkspace()).error?.status).toBe(500)
  })
})
