"use client"

import { Trash2 } from "lucide-react"
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react"
import { NODE_SIZE } from "@/lib/auto-layout"
import { cn } from "@/lib/utils"
import { SIMULATED_STEPS, type NodeType, type NodeData } from "@/lib/workflow-types"
import { modelName } from "@/lib/models"
import { StatusBadge } from "@/components/ui/status-badge"
import { Button } from "@/components/ui/button"
import { NodeIcon } from "./node-icon"
import { NODE_TYPES } from "./node-types"

export type WorkflowNodeData = NodeData & { isHighlighted?: boolean; customOnDelete?: () => void }
export type WorkflowNodeType = Node<WorkflowNodeData, NodeType>

export type WorkflowNodeProps = NodeProps<WorkflowNodeType>

function detailOf(type: NodeType, { label, model, tools }: NodeData) {
  if (type === "agent" && model) {
    const toolCount = tools?.length ?? 0
    return toolCount > 0
      ? `${modelName(model)}, ${toolCount} ${toolCount === 1 ? "tool" : "tools"}`
      : modelName(model)
  }
  return label === NODE_TYPES[type].label ? null : NODE_TYPES[type].label
}

export function CanvasNode({ data, selected, type }: WorkflowNodeProps) {
  const detail = detailOf(type, data)
  const isMarked = selected || data.isHighlighted
  const handleClasses = cn(
    "!bg-background !z-30 !h-5 !w-5 !rounded-full !border-[3px] !transition-colors",
    selected ? "!border-primary-text" : "!border-muted-foreground",
  )

  return (
    <div
      style={NODE_SIZE}
      className={cn(
        "group bg-card animate-in fade-in duration-slow relative flex items-center gap-3 rounded-lg border px-4 transition-[border-color,box-shadow]",
        isMarked ? "border-primary-text ring-primary-text ring-1" : "hover:border-muted-foreground",
        "cursor-grab active:cursor-grabbing",
      )}
    >
      {type !== "start" && (
        <Handle
          type="target"
          position={Position.Left}
          id="input"
          className={cn(handleClasses, "!-left-2.5")}
        />
      )}

      <NodeIcon type={type} />
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-sm font-medium" title={data.label}>
          {data.label}
        </h3>
        {SIMULATED_STEPS[type] ? (
          <StatusBadge status="simulated" />
        ) : (
          detail && <p className="text-muted-foreground truncate text-xs">{detail}</p>
        )}
      </div>

      <Button
        variant="outline"
        size="icon"
        className="nodrag nopan bg-card hover:text-destructive-text absolute -top-3.5 right-3 h-7 w-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
        onClick={(e) => {
          e.stopPropagation()
          data.customOnDelete?.()
        }}
        aria-label="Delete node"
        title="Delete node"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>

      {type !== "end" && (
        <Handle
          type="source"
          position={Position.Right}
          id="output"
          className={cn(handleClasses, "!-right-2.5 cursor-crosshair")}
        />
      )}
    </div>
  )
}
