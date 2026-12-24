import { describe, it, expect, vi } from "vitest"
import { applyAutoLayout, NODE_SIZE } from "@/lib/auto-layout"
import { workflowTemplates } from "@/lib/workflow-templates"
import { POST } from "@/app/api/templates/[id]/route"
import type { Connection, NodeType, Workflow, WorkflowNode } from "@/lib/workflow-types"

vi.mock("@/lib/db/workspaces", () => ({ getCurrentWorkspace: async () => ({ id: "local" }) }))
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServerClient: async () => null }))

const node = (id: string, type: NodeType = "agent", parentId?: string): WorkflowNode => ({
  id,
  type,
  parentId,
  position: { x: 0, y: 0 },
  data: { label: id },
})
/** `line("a > b")` connects a to b. */
const line = (text: string): Connection => {
  const [sourceId, targetId] = text.split(" > ")
  return { id: text, sourceId, targetId }
}
const layout = (nodes: WorkflowNode[], connections: Connection[]) =>
  new Map(applyAutoLayout(nodes, connections).map((n) => [n.id, n]))

const overlap = (a: WorkflowNode, b: WorkflowNode) =>
  Math.abs(a.position.x - b.position.x) < NODE_SIZE.width &&
  Math.abs(a.position.y - b.position.y) < NODE_SIZE.height

describe("auto layout", () => {
  it.each(workflowTemplates.map(({ id }) => id))("goes from left to right in %s", async (id) => {
    const request = new Request("http://localhost", { method: "POST", body: "{}" })
    const res = await POST(request as never, { params: Promise.resolve({ id }) })
    const { nodes, connections }: Workflow = await res.json()

    nodes.forEach((a, i) =>
      nodes.slice(i + 1).forEach((b) => expect(overlap(a, b), `${a.id} and ${b.id}`).toBe(false)),
    )
    const xOf = (nodeId: string) => nodes.find((n) => n.id === nodeId)!.position.x
    for (const { sourceId, targetId } of connections) {
      expect(xOf(targetId)).toBeGreaterThan(xOf(sourceId))
    }
  })

  it("leaves a free row for a line that jumps over a node", () => {
    const nodes = layout(
      ["a", "b", "c"].map((id) => node(id)),
      [line("a > b"), line("b > c"), line("a > c")],
    )
    const middle = nodes.get("a")!.position.y + NODE_SIZE.height / 2
    const { y } = nodes.get("b")!.position
    expect(nodes.get("c")!.position.y).toBe(nodes.get("a")!.position.y)
    expect(middle < y || middle > y + NODE_SIZE.height).toBe(true)
  })

  it("ends when the workflow goes in a circle", () => {
    const nodes = layout(
      ["a", "b", "c"].map((id) => node(id)),
      [line("a > b"), line("b > c"), line("c > b")],
    )
    const xs = ["a", "b", "c"].map((id) => nodes.get(id)!.position.x)
    expect(xs).toEqual([...xs].sort((x1, x2) => x1 - x2))
    expect(new Set(xs).size).toBe(3)
  })

  it("puts a node without connections below the others", () => {
    const nodes = layout(
      ["a", "alone", "b"].map((id) => node(id)),
      [line("a > b")],
    )
    expect(nodes.get("alone")!.position.y).toBeGreaterThan(nodes.get("a")!.position.y)
    expect(nodes.get("a")!.position.y).toBe(nodes.get("b")!.position.y)
  })

  it("keeps the nodes of a frame in it, and connects the frame", () => {
    const nodes = layout(
      [
        node("start"),
        node("frame", "frame"),
        node("a", "agent", "frame"),
        node("b", "agent", "frame"),
        node("end"),
      ],
      [line("start > a"), line("a > b"), line("b > end")],
    )
    const { style, position, data } = nodes.get("frame")!
    expect(data).toMatchObject(style!)
    for (const id of ["a", "b"]) {
      const { x, y } = nodes.get(id)!.position
      expect(x).toBeGreaterThanOrEqual(0)
      expect(y).toBeGreaterThanOrEqual(0)
      expect(x + NODE_SIZE.width).toBeLessThanOrEqual(style!.width!)
      expect(y + NODE_SIZE.height).toBeLessThanOrEqual(style!.height!)
    }
    expect(position.x).toBeGreaterThan(nodes.get("start")!.position.x)
    expect(nodes.get("end")!.position.x).toBeGreaterThanOrEqual(position.x + style!.width!)
  })
})
