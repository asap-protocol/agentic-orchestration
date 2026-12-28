import { beforeEach, expect, it, vi } from "vitest"
import { POST } from "@/app/api/workflows/[id]/delete-items/route"
import { PATCH } from "@/app/api/workflows/[id]/nodes/route"
import { createWorkflow, getWorkflow } from "@/lib/db/workflows"
import type { WorkflowNode } from "@/lib/workflow-types"

vi.mock("@/lib/db/workspaces", () => ({ getCurrentWorkspace: async () => ({ id: "mine" }) }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: async () => null }))

const node = (id: string): WorkflowNode => ({
  id,
  type: "agent",
  position: { x: 0, y: 0 },
  data: { label: id },
})

let workflowId: string
beforeEach(async () => {
  const workflow = await createWorkflow("mine", {
    name: "Test",
    description: "",
    nodes: ["a", "b", "c"].map(node),
    connections: [
      { id: "ab", sourceId: "a", targetId: "b" },
      { id: "bc", sourceId: "b", targetId: "c" },
      { id: "ca", sourceId: "c", targetId: "a" },
    ],
  })
  workflowId = workflow.id
})

const send = (route: typeof PATCH, body: unknown, id = workflowId) =>
  route(new Request("http://localhost", { method: "POST", body: JSON.stringify(body) }), {
    params: Promise.resolve({ id }),
  })
const savedWorkflow = () => getWorkflow(workflowId, "mine")

it("moves many nodes, and only their place changes", async () => {
  const place = (id: string, x: number) => ({ id, position: { x, y: 5 }, data: { label: "No" } })
  const response = await send(PATCH, [place("a", 10), place("c", 30), place("gone", 90)])

  const { nodes } = await response.json()
  expect(nodes).toEqual([
    { ...node("a"), position: { x: 10, y: 5 } },
    node("b"),
    { ...node("c"), position: { x: 30, y: 5 } },
  ])
  expect((await savedWorkflow())?.nodes).toEqual(nodes)
})

it("deletes nodes with their connections, and other connections", async () => {
  const response = await send(POST, { nodeIds: ["a"], connectionIds: ["bc"] })

  expect(await response.json()).toMatchObject({ nodes: [node("b"), node("c")], connections: [] })
  expect((await savedWorkflow())?.nodes).toHaveLength(2)
})

it.each([
  ["a place without y", PATCH, [{ id: "a", position: { x: 1 } }], "0.position.y"],
  ["a list that is not a list", PATCH, { id: "a" }, "body"],
  ["no connection ids", POST, { nodeIds: ["a"] }, "connectionIds"],
])("refuses %s", async (_, route, body, field) => {
  const response = await send(route, body)
  expect(response.status).toBe(400)
  expect((await response.json()).error).toContain(`Invalid ${field}`)
  expect((await savedWorkflow())?.nodes).toEqual(["a", "b", "c"].map(node))
})

it.each([
  ["PATCH", PATCH, []],
  ["POST", POST, { nodeIds: [], connectionIds: [] }],
])("answers 404 to a %s of a workflow that does not exist", async (_, route, body) => {
  expect((await send(route, body, "gone")).status).toBe(404)
})
