import { cn } from "@/lib/utils"
import type { NodeType } from "@/lib/workflow-types"
import { NODE_TYPES } from "./node-types"

const COLOR_CLASSES = {
  "node-flow": "bg-node-flow/12 text-node-flow",
  "node-agent": "bg-node-agent/12 text-node-agent",
  "node-decision": "bg-node-decision/12 text-node-decision",
  "node-external": "bg-node-external/12 text-node-external",
}

export function NodeIcon({ type }: { type: NodeType }) {
  const { icon: Icon, colorToken } = NODE_TYPES[type]
  return (
    <span className={cn("shrink-0 rounded-md p-2", COLOR_CLASSES[colorToken])}>
      <Icon className="size-4" />
    </span>
  )
}
