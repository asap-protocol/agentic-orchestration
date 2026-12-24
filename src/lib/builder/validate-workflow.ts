import type { Workflow } from "@/lib/workflow-types"

export interface WorkflowProblem {
  message: string
  nodeId?: string
  /** A run cannot start. Other problems only make a worse run. */
  isBlocking?: boolean
}

/** What to look at before a run. */
export function validateWorkflow({
  nodes,
  connections,
}: Pick<Workflow, "nodes" | "connections">): WorkflowProblem[] {
  const problems: WorkflowProblem[] = []
  if (!nodes.some(({ type }) => type === "start")) {
    problems.push({ message: "Add a Start node. Each run begins there.", isBlocking: true })
  }
  for (const { id: nodeId, type, data } of nodes) {
    if (type === "start" || type === "frame") continue
    if (!connections.some(({ targetId }) => targetId === nodeId)) {
      problems.push({ nodeId, message: `${data.label} has no input, so a run does not reach it.` })
    }
    if (type === "agent" && !data.systemPrompt?.trim()) {
      problems.push({ nodeId, message: `${data.label} has no system prompt.` })
    }
    if (
      type === "condition" &&
      connections.filter(({ sourceId }) => sourceId === nodeId).length < 2
    ) {
      problems.push({ nodeId, message: `${data.label} needs two branches or more.` })
    }
  }
  return problems
}
