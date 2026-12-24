import { expect, it } from "vitest"
import { validateWorkflow } from "@/lib/builder/validate-workflow"
import { workflowTemplates } from "@/lib/workflow-templates"
import type { NodeData, NodeType } from "@/lib/workflow-types"

const node = (type: NodeType, data: Partial<NodeData> = {}) => ({
  id: type,
  type,
  position: { x: 0, y: 0 },
  data: { label: `My ${type}`, ...data },
})
const line = (sourceId: string, targetId: string) => ({
  id: `${sourceId}-${targetId}`,
  sourceId,
  targetId,
})

it("needs a Start", () => {
  expect(validateWorkflow({ nodes: [], connections: [] })).toEqual([
    { message: "Add a Start node. Each run begins there.", isBlocking: true },
  ])
})

it("names the node of each problem", () => {
  const nodes = [
    node("start"),
    node("frame"),
    node("agent", { systemPrompt: " " }),
    node("condition"),
    node("end"),
  ]
  const connections = [line("start", "agent"), line("condition", "end")]
  const problems = validateWorkflow({ nodes, connections })
  expect(problems.map(({ nodeId, message }) => [nodeId, message])).toEqual([
    ["agent", "My agent has no system prompt."],
    ["condition", "My condition has no input, so a run does not reach it."],
    ["condition", "My condition needs two branches or more."],
  ])
})

it.each(workflowTemplates)("finds no problem in the template $name", (template) => {
  const nodes = template.nodes.map((n, i) => ({ ...n, id: `node-${i}`, position: { x: 0, y: 0 } }))
  const connections = template.connections.map((c, i) => ({ ...c, id: `${i}` }))
  expect(validateWorkflow({ nodes, connections })).toEqual([])
})
