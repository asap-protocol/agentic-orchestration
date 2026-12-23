import {
  Bot,
  FileSearch,
  Frame,
  GitBranch,
  type LucideIcon,
  Play,
  Plug,
  Shield,
  Square,
  UserCheck,
} from "lucide-react"
import type { NodeType } from "@/lib/workflow-types"

interface NodeTypeDefinition {
  label: string
  description: string
  icon: LucideIcon
  /** A CSS variable in globals.css. DESIGN.md says what each family means. */
  colorToken: "node-flow" | "node-agent" | "node-decision" | "node-external"
}

export const NODE_TYPES: Record<NodeType, NodeTypeDefinition> = {
  start: {
    label: "Start",
    description: "Entry point of workflow",
    icon: Play,
    colorToken: "node-flow",
  },
  end: {
    label: "End",
    description: "Terminal node",
    icon: Square,
    colorToken: "node-flow",
  },
  agent: {
    label: "Agent",
    description: "AI agent with tools",
    icon: Bot,
    colorToken: "node-agent",
  },
  condition: {
    label: "Condition",
    description: "Branch workflow logic",
    icon: GitBranch,
    colorToken: "node-decision",
  },
  guardrail: {
    label: "Guardrail",
    description: "Content moderation",
    icon: Shield,
    colorToken: "node-decision",
  },
  "user-approval": {
    label: "User Approval",
    description: "Manual approval gate",
    icon: UserCheck,
    colorToken: "node-decision",
  },
  mcp: {
    label: "MCP Server",
    description: "External tool server",
    icon: Plug,
    colorToken: "node-external",
  },
  "file-search": {
    label: "File Search",
    description: "Search documents",
    icon: FileSearch,
    colorToken: "node-external",
  },
  frame: {
    label: "Frame",
    description: "Group of nodes",
    icon: Frame,
    colorToken: "node-flow",
  },
}
