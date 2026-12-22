export type NodeType =
  | "agent"
  | "guardrail"
  | "condition"
  | "mcp"
  | "user-approval"
  | "file-search"
  | "start"
  | "end"
  | "frame"

export interface Position {
  x: number
  y: number
}

export interface WorkflowNode {
  id: string
  type: NodeType
  position: Position
  data: NodeData
  selected?: boolean
  parentId?: string
  /** For React Flow parent nodes: width and height in px */
  style?: { width?: number; height?: number }
}

export interface NodeData {
  [key: string]: unknown
  label: string
  description?: string
  /** Frame-specific: width and height in px */
  width?: number
  height?: number
  agentId?: string
  model?: string
  systemPrompt?: string
  tools?: string[]
  guardrailType?: "jailbreak" | "pii" | "custom"
  guardrailConfig?: Record<string, unknown>
  condition?: string
  mcpServer?: string
  fileTypes?: string[]
}

export interface Connection {
  id: string
  sourceId: string
  targetId: string
  sourceHandle?: string
  targetHandle?: string
  label?: string
}

export interface Workflow {
  id: string
  workspaceId?: string
  name: string
  description: string
  nodes: WorkflowNode[]
  connections: Connection[]
  version: number
  createdAt: Date
  updatedAt: Date
}

export interface CanvasState {
  zoom: number
  pan: Position
  selectedNodeId: string | null
  selectedConnectionId: string | null
  isDragging: boolean
  isConnecting: boolean
  connectionStart: { nodeId: string; handle: string } | null
}

export const NODE_COLORS: Record<NodeType, string> = {
  start: "emerald",
  end: "rose",
  agent: "blue",
  guardrail: "amber",
  condition: "purple",
  mcp: "cyan",
  "user-approval": "orange",
  "file-search": "teal",
  frame: "zinc",
}

/** Hex colors for SVG gradients (edges) */
/**
 * Steps that do no real work yet: a run writes this message and goes on. When a step gets a real
 * implementation in the executor, remove it from this list.
 */
export const SIMULATED_STEPS: Partial<Record<NodeType, string>> = {
  guardrail: "Not checked. The message went on as it is.",
  "user-approval": "Nobody was asked. The step approved itself.",
  mcp: "The MCP server was not called.",
  "file-search": "No file was searched.",
}

export const NODE_COLORS_HEX: Record<NodeType, string> = {
  start: "#10b981",
  end: "#f43f5e",
  agent: "#3b82f6",
  guardrail: "#f59e0b",
  condition: "#a855f7",
  mcp: "#06b6d4",
  "user-approval": "#f97316",
  "file-search": "#14b8a6",
  frame: "#71717a",
}

export const NODE_ICONS: Record<NodeType, string> = {
  start: "Play",
  end: "Square",
  agent: "Bot",
  guardrail: "Shield",
  condition: "GitBranch",
  mcp: "Plug",
  "user-approval": "UserCheck",
  "file-search": "FileSearch",
  frame: "Frame",
}

export interface WorkflowExecution {
  id: string
  workflowId: string
  status: "running" | "completed" | "failed" | "paused"
  startedAt: Date
  completedAt?: Date
  currentNodeId?: string
  context: ExecutionContext
  logs: ExecutionLog[]
  input?: unknown
  result?: unknown
  steps?: unknown
  error?: string
}

export interface ExecutionContext {
  input: string
  variables: Record<string, unknown>
  messages: Array<{ role: string; content: string }>
}

export interface ExecutionLog {
  id: string
  nodeId: string
  timestamp: Date
  type: "info" | "success" | "error" | "tool-call" | "tool-result"
  message: string
  data?: unknown
  duration?: number
  /** The step did no real work. */
  simulated?: boolean
}

export interface NodeExecutionResult {
  success: boolean
  output?: unknown
  error?: string
  logs: ExecutionLog[]
  nextNodeId?: string
}

export interface WorkflowVersion {
  id: string
  workflowId: string
  version: number
  name: string
  description?: string
  nodes: WorkflowNode[]
  connections: Connection[]
  createdAt: Date
  createdBy?: string
  tags?: string[]
}

export interface VersionComparison {
  added: { nodes: WorkflowNode[]; connections: Connection[] }
  removed: { nodes: WorkflowNode[]; connections: Connection[] }
  modified: { nodes: Array<{ old: WorkflowNode; new: WorkflowNode }> }
}
