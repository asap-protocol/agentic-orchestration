import { beforeEach, expect, it, vi } from "vitest"
import { PATCH } from "@/app/api/workflows/[id]/connections/[connectionId]/route"
import { createWorkflow, getWorkflow } from "@/lib/db/workflows"

const { workspaceMock, supabaseMock } = vi.hoisted(() => ({
  workspaceMock: vi.fn(),
  supabaseMock: vi.fn(),
}))
vi.mock("@/lib/db/workspaces", () => ({ getCurrentWorkspace: () => workspaceMock() }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: supabaseMock }))

let workflowId: string
beforeEach(async () => {
  supabaseMock.mockResolvedValue(null)
  workspaceMock.mockResolvedValue({ id: "mine", name: "mine" })
  const workflow = await createWorkflow("mine", {
    name: "Test",
    description: "",
    nodes: [],
    connections: [
      { id: "c1", sourceId: "a", targetId: "b", label: "yes" },
      { id: "c2", sourceId: "a", targetId: "c", label: "no" },
    ],
  })
  workflowId = workflow.id
})

const patch = (connectionId: string, body: unknown) =>
  PATCH(new Request("http://localhost", { method: "PATCH", body: JSON.stringify(body) }), {
    params: Promise.resolve({ id: workflowId, connectionId }),
  })
const savedLabels = async () =>
  (await getWorkflow(workflowId, "mine"))?.connections.map(({ label }) => label)

it("changes the label of one connection", async () => {
  expect((await patch("c1", { label: " billing " })).status).toBe(200)
  expect(await savedLabels()).toEqual(["billing", "no"])
})

it.each([
  ["a label of 81 characters", "c1", { label: "x".repeat(81) }],
  ["no label", "c1", {}],
  ["a connection that does not exist", "c9", { label: "billing" }],
])("refuses %s", async (_, connectionId, body) => {
  expect((await patch(connectionId, body)).status).toBe(400)
  expect(await savedLabels()).toEqual(["yes", "no"])
})

it("reads and writes only in the workspace of the user", async () => {
  const filters: [string, string][] = []
  const row = { id: workflowId, nodes: [], connections: [{ id: "c1" }] }
  const query = {
    select: () => query,
    update: () => query,
    eq: (column: string, value: string) => {
      filters.push([column, value])
      return query
    },
    maybeSingle: async () => ({ data: row, error: null }),
    single: async () => ({ data: row, error: null }),
  }
  supabaseMock.mockResolvedValue({ from: () => query })

  expect((await patch("c1", { label: "billing" })).status).toBe(200)
  const inMyWorkspace = [
    ["id", workflowId],
    ["workspace_id", "mine"],
  ]
  expect(filters).toEqual([...inMyWorkspace, ...inMyWorkspace])
})
