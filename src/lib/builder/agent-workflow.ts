import { NODE_TYPES } from "@/components/builder/node-types"
import { COLUMN_WIDTH } from "@/lib/auto-layout"
import type { NodeData } from "@/lib/workflow-types"

/** Start, an agent and End, connected. */
export const agentWorkflow = (agent: NodeData) => ({
  nodes: (["start", "agent", "end"] as const).map((type, i) => ({
    id: type,
    type,
    position: { x: i * COLUMN_WIDTH, y: 0 },
    data: type === "agent" ? agent : { label: NODE_TYPES[type].label },
  })),
  connections: [
    { id: "start-agent", sourceId: "start", targetId: "agent" },
    { id: "agent-end", sourceId: "agent", targetId: "end" },
  ],
})
