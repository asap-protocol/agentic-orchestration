import {
  SIMULATED_STEPS,
  type Workflow,
  type WorkflowNode,
  type WorkflowExecution,
  type ExecutionLog,
  type NodeExecutionResult,
} from "./workflow-types"
import { toGatewayModel } from "./models"
import { generateText, type ModelMessage } from "ai"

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

      this.addLog("start", "info", "Workflow execution started")

      let currentNode = this.getNextNode(startNode.id)
      const path: WorkflowNode[] = []

      while (currentNode && currentNode.type !== "end") {
        // The next step depends only on the graph, so a step that comes back never ends.
        // shortcut: no loops at all, allow some turns when a condition reads the last output.
        if (path.includes(currentNode)) {
          const circle = [...path.slice(path.indexOf(currentNode)), currentNode]
          throw new Error(
            `The workflow goes in a circle and never ends: ${circle.map((n) => n.data.label).join(" → ")}. Remove one of these connections, or connect it to a step outside the circle.`,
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
      this.addLog("end", "success", "Workflow execution completed")
      this.notifyUpdate()

      return this.execution
    } catch (error) {
      this.execution.status = "failed"
      this.execution.completedAt = new Date()
      this.addLog("system", "error", error instanceof Error ? error.message : "Unknown error")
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
        message: `${node.data.label}: ${simulatedMessage}`,
        simulated: true,
      })
      return { success: true, logs }
    }

    try {
      switch (node.type) {
        case "agent":
          return await this.executeAgentNode(node, logs, startTime)
        case "condition":
          return await this.executeConditionNode(node, logs, startTime)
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

  private async executeConditionNode(
    node: WorkflowNode,
    logs: ExecutionLog[],
    startTime: number,
  ): Promise<NodeExecutionResult> {
    logs.push({
      id: crypto.randomUUID(),
      nodeId: node.id,
      timestamp: new Date(),
      type: "info",
      message: `Evaluating condition: ${node.data.condition}`,
    })

    const condition = node.data.condition || "true"
    let result = false

    try {
      result = condition.toLowerCase() === "true"
    } catch (_error) {
      logs.push({
        id: crypto.randomUUID(),
        nodeId: node.id,
        timestamp: new Date(),
        type: "error",
        message: "Failed to evaluate condition",
        duration: Date.now() - startTime,
      })
      return { success: false, error: "Condition evaluation failed", logs }
    }

    const connections = this.workflow.connections.filter((c) => c.sourceId === node.id)
    const nextConnection =
      connections.find((c) => (result ? c.label === "true" : c.label === "false")) || connections[0]

    logs.push({
      id: crypto.randomUUID(),
      nodeId: node.id,
      timestamp: new Date(),
      type: "success",
      message: `Condition evaluated to: ${result}`,
      data: { result },
      duration: Date.now() - startTime,
    })

    return { success: true, logs, nextNodeId: nextConnection?.targetId }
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
