import type {
  Connection,
  ExecutionLog,
  WorkflowExecution,
  WorkflowNode,
} from "@/lib/workflow-types"

export type NodeRunState = "running" | "done" | "failed" | "not-reached"

/** What a run says about each node. A node that waits for its turn has no state. */
export function nodeRunStates(
  run: WorkflowExecution,
  nodes: WorkflowNode[],
): Map<string, NodeRunState> {
  const states = new Map<string, NodeRunState>()
  if (run.status !== "running") {
    for (const { id, type } of nodes) if (type !== "frame") states.set(id, "not-reached")
  }
  for (const { nodeId } of run.logs) states.set(nodeId, "done")
  if (run.currentNodeId && (run.status === "running" || run.status === "failed")) {
    states.set(run.currentNodeId, run.status)
  }
  return states
}

/** The connection between the step that ended last and the step that works now. */
export function activeConnectionId(
  run: WorkflowExecution,
  connections: Connection[],
): string | undefined {
  if (run.status !== "running") return undefined
  const lastNodeId = run.logs.at(-1)?.nodeId
  return connections.find((c) => c.sourceId === lastNodeId && c.targetId === run.currentNodeId)?.id
}

export interface RunStep {
  nodeId: string
  /** Empty while the step works. */
  logs: ExecutionLog[]
}

/** The logs of a run, one entry for each visit to a node. */
export function runSteps(run: WorkflowExecution): RunStep[] {
  const steps: RunStep[] = []
  for (const log of run.logs) {
    if (steps.at(-1)?.nodeId === log.nodeId) steps.at(-1)!.logs.push(log)
    else steps.push({ nodeId: log.nodeId, logs: [log] })
  }
  if (run.status === "running" && run.currentNodeId && run.currentNodeId !== steps.at(-1)?.nodeId) {
    steps.push({ nodeId: run.currentNodeId, logs: [] })
  }
  return steps
}
