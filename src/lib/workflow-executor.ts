import {
  SIMULATED_STEPS,
  type Connection,
  type Workflow,
  type WorkflowNode,
  type WorkflowExecution,
  type ExecutionLog,
  type NodeExecutionResult,
} from "./workflow-types"
import { calculateTool } from "./calculate-tool"
import { toGatewayModel } from "./models"
import { generateText, isStepCount, type ModelMessage } from "ai"

/** A run that goes in a circle stops after it did one step this many times. */
const MAX_VISITS = 10

/**
 * The branch of a condition that the output selects: the one whose label is a word of the output.
 * With more than one, the first word wins, because an answer starts with the verdict. Without one,
 * the branch with the label "else".
 *
 * @example
 * chooseBranch([{ label: "technical" }, { label: "billing" }], "It is a billing question.")
 */
function chooseBranch(branches: Connection[], output: string): Connection | undefined {
  const labelOf = ({ label }: Connection) => label?.trim().toLowerCase() ?? ""
  const words = branches
    .map(labelOf)
    .filter((label) => label && label !== "else")
    .sort((a, b) => b.length - a.length)
    .map((label) => label.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&"))
  const word =
    words.length > 0 &&
    output.match(
      new RegExp(`(?<![\\p{L}\\p{N}_])(?:${words.join("|")})(?![\\p{L}\\p{N}_])`, "iu"),
    )?.[0]
  return branches.find((branch) => labelOf(branch) === (word ? word.toLowerCase() : "else"))
}

export class WorkflowExecutor {
  private execution: WorkflowExecution
  private workflow: Workflow
  private onUpdate?: (execution: WorkflowExecution) => void

  constructor(
    workflow: Workflow,
    input: string,
    onUpdate?: (execution: WorkflowExecution) => void,
    correlationId?: string,
  ) {
    this.workflow = workflow
    this.onUpdate = onUpdate
    this.execution = {
      id: crypto.randomUUID(),
      workflowId: workflow.id,
      status: "running",
      startedAt: new Date(),
      context: {
        input,
        variables: {},
        messages: [{ role: "user", content: input }],
      },
      logs: [],
      correlationId,
    }
  }

  async execute(): Promise<WorkflowExecution> {
    try {
      const startNode = this.workflow.nodes.find((n) => n.type === "start")
      if (!startNode) {
        throw new Error("No start node found in workflow")
      }

      this.execution.currentNodeId = startNode.id
      this.addLog(startNode.id, "info", "Workflow execution started")

      let currentNode = this.getNextNode(startNode.id)
      const path: WorkflowNode[] = []

      while (currentNode && currentNode.type !== "end") {
        if (path.filter((node) => node === currentNode).length === MAX_VISITS) {
          const circle = [...path.slice(path.lastIndexOf(currentNode)), currentNode]
          throw new Error(
            `The run stopped, because it goes in a circle and did the same step ${MAX_VISITS} times: ${circle.map((n) => n.data.label).join(" → ")}. Add a condition that leaves the circle, or remove one of these connections.`,
          )
        }
        path.push(currentNode)

        this.execution.currentNodeId = currentNode.id
        this.notifyUpdate()

        const result = await this.executeNode(currentNode)

        if (!result.success) {
          this.execution.status = "failed"
          this.execution.completedAt = new Date()
          this.addLog(currentNode.id, "error", result.error || "Node execution failed")
          this.notifyUpdate()
          return this.execution
        }

        result.logs.forEach((log) => this.execution.logs.push(log))

        if (result.output) {
          this.execution.context.variables[currentNode.id] = result.output
        }

        if (result.nextNodeId) {
          currentNode = this.workflow.nodes.find((n) => n.id === result.nextNodeId)
        } else {
          currentNode = this.getNextNode(currentNode.id)
        }

        this.notifyUpdate()
      }

      this.execution.status = "completed"
      this.execution.completedAt = new Date()
      if (currentNode) this.execution.currentNodeId = currentNode.id
      this.addLog(
        this.execution.currentNodeId ?? startNode.id,
        "success",
        "Workflow execution completed",
      )
      this.notifyUpdate()

      return this.execution
    } catch (error) {
      this.execution.status = "failed"
      this.execution.completedAt = new Date()
      this.addLog(
        this.execution.currentNodeId ?? "system",
        "error",
        error instanceof Error ? error.message : "Unknown error",
      )
      this.notifyUpdate()
      return this.execution
    }
  }

  private async executeNode(node: WorkflowNode): Promise<NodeExecutionResult> {
    const startTime = Date.now()
    const logs: ExecutionLog[] = []

    const simulatedMessage = SIMULATED_STEPS[node.type]
    if (simulatedMessage) {
      logs.push({
        id: crypto.randomUUID(),
        nodeId: node.id,
        timestamp: new Date(),
        type: "info",
        message: simulatedMessage,
        simulated: true,
      })
      return { success: true, logs }
    }

    try {
      switch (node.type) {
        case "agent":
          return await this.executeAgentNode(node, logs, startTime)
        case "condition":
          return this.executeConditionNode(node, logs, startTime)
        default:
          logs.push({
            id: crypto.randomUUID(),
            nodeId: node.id,
            timestamp: new Date(),
            type: "info",
            message: `Skipping node type: ${node.type}`,
          })
          return { success: true, logs }
      }
    } catch (error) {
      logs.push({
        id: crypto.randomUUID(),
        nodeId: node.id,
        timestamp: new Date(),
        type: "error",
        message: error instanceof Error ? error.message : "Unknown error",
        duration: Date.now() - startTime,
      })
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        logs,
      }
    }
  }

  private async executeAgentNode(
    node: WorkflowNode,
    logs: ExecutionLog[],
    startTime: number,
  ): Promise<NodeExecutionResult> {
    logs.push({
      id: crypto.randomUUID(),
      nodeId: node.id,
      timestamp: new Date(),
      type: "info",
      message: `Executing agent: ${node.data.label}`,
    })

    const model = toGatewayModel(node.data.model)
    const systemPrompt = node.data.systemPrompt || "You are a helpful assistant."

    try {
      const { text } = await generateText({
        model,
        system: systemPrompt,
        messages: this.execution.context.messages as ModelMessage[],
        // The other tools give invented answers, so a run does not call them.
        ...(node.data.tools?.includes("calculate") && {
          tools: { calculate: calculateTool },
          stopWhen: isStepCount(5),
        }),
      })

      this.execution.context.messages.push({
        role: "assistant",
        content: text,
      })

      logs.push({
        id: crypto.randomUUID(),
        nodeId: node.id,
        timestamp: new Date(),
        type: "success",
        message: "Agent response generated",
        data: { response: text },
        duration: Date.now() - startTime,
      })

      return { success: true, output: text, logs }
    } catch (error) {
      logs.push({
        id: crypto.randomUUID(),
        nodeId: node.id,
        timestamp: new Date(),
        type: "error",
        message: error instanceof Error ? error.message : "Agent execution failed",
        duration: Date.now() - startTime,
      })
      return {
        success: false,
        error: error instanceof Error ? error.message : "Agent execution failed",
        logs,
      }
    }
  }

  private executeConditionNode(
    node: WorkflowNode,
    logs: ExecutionLog[],
    startTime: number,
  ): NodeExecutionResult {
    const output = this.execution.context.messages.at(-1)?.content ?? ""
    const branches = this.workflow.connections.filter((c) => c.sourceId === node.id)
    const branch = chooseBranch(branches, output)
    if (!branch) {
      const labels = branches.map(({ label }) => label || "(no label)").join(", ")
      return {
        success: false,
        error: `No branch matches the output "${output.slice(0, 200)}". The labels are: ${labels || "(no branches)"}. Add a branch with the label "else" for all other outputs.`,
        logs,
      }
    }

    const target = this.workflow.nodes.find((n) => n.id === branch.targetId)
    logs.push({
      id: crypto.randomUUID(),
      nodeId: node.id,
      timestamp: new Date(),
      type: "success",
      message: `Branch "${branch.label}": goes to ${target?.data.label}`,
      duration: Date.now() - startTime,
    })
    return { success: true, logs, nextNodeId: branch.targetId }
  }

  private getNextNode(currentNodeId: string): WorkflowNode | undefined {
    const connection = this.workflow.connections.find((c) => c.sourceId === currentNodeId)
    if (!connection) return undefined
    return this.workflow.nodes.find((n) => n.id === connection.targetId)
  }

  private addLog(nodeId: string, type: ExecutionLog["type"], message: string, data?: unknown) {
    this.execution.logs.push({
      id: crypto.randomUUID(),
      nodeId,
      timestamp: new Date(),
      type,
      message,
      data,
    })
  }

  private notifyUpdate() {
    if (this.onUpdate) {
      this.onUpdate({ ...this.execution })
    }
  }

  getExecution(): WorkflowExecution {
    return this.execution
  }
}
