"use client"

import { useContext, useState } from "react"
import { CheckCircle2, Loader2, Plus, Trash2, XCircle } from "lucide-react"
import { Handle, Position, useStore, type NodeProps, type Node } from "@xyflow/react"
import { NODE_SIZE } from "@/lib/auto-layout"
import type { NodeRunState } from "@/lib/builder/run-state"
import { cn } from "@/lib/utils"
import { SIMULATED_STEPS, type NodeType, type NodeData } from "@/lib/workflow-types"
import { modelName } from "@/lib/models"
import { StatusBadge } from "@/components/ui/status-badge"
import { Button } from "@/components/ui/button"
import { NodeIcon } from "./node-icon"
import { NodePicker } from "./node-picker"
import { NODE_TYPES } from "./node-types"
import { ShownRunContext } from "./shown-run-context"

export type WorkflowNodeData = NodeData & {
  /** The user added it. The nodes of a workflow that opens do not move or fade. */
  isNew?: boolean
  customOnDelete?: () => void
  customOnAddNext?: (type: NodeType) => void
}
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

const RUN_BORDERS: Partial<Record<NodeRunState, string>> = {
  running: "border-info ring-info ring-1",
  failed: "border-destructive ring-destructive ring-1",
  "not-reached": "opacity-60",
}

export function CanvasNode({ id, data, selected, type }: WorkflowNodeProps) {
  const runState = useContext(ShownRunContext).nodeStates?.get(id)
  const [isNew] = useState(data.isNew)
  const detail = detailOf(type, data)
  const isOnlySelected = useStore(
    ({ nodes }) => selected && nodes.filter((node) => node.selected).length === 1,
  )
  const handleClasses = cn(
    "!bg-background !z-30 !h-5 !w-5 !rounded-full !border-[3px] !transition-colors",
    // 44 px for a finger. The mouse keeps the size of the circle.
    "pointer-coarse:after:absolute pointer-coarse:after:-inset-4",
    selected ? "!border-primary-text" : "!border-muted-foreground",
  )

  return (
    <div
      style={NODE_SIZE}
      className={cn(
        "group bg-card relative flex items-center gap-3 rounded-lg border px-4 transition-[border-color,box-shadow,opacity]",
        selected
          ? "border-primary-text ring-primary-text ring-1"
          : ((runState && RUN_BORDERS[runState]) ?? "hover:border-muted-foreground"),
        "cursor-grab active:cursor-grabbing",
        isNew && "animate-in fade-in duration-slow",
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

      {runState === "running" ? (
        <span className="bg-info/12 text-info shrink-0 rounded-md p-2">
          <Loader2 className="size-4 animate-spin" />
        </span>
      ) : (
        <NodeIcon type={type} />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium" title={data.label}>
          {data.label}
        </p>
        {runState === "running" ? (
          <p className="text-info text-xs">Running</p>
        ) : runState === "failed" ? (
          <p className="text-destructive-text text-xs">Failed</p>
        ) : SIMULATED_STEPS[type] ? (
          <StatusBadge status="simulated" />
        ) : (
          detail && <p className="text-muted-foreground truncate text-xs">{detail}</p>
        )}
      </div>
      {runState === "done" && (
        <CheckCircle2
          className="text-success animate-in fade-in duration-base size-4 shrink-0"
          aria-label="Done"
        />
      )}
      {runState === "failed" && <XCircle className="text-destructive-text size-4 shrink-0" />}

      {data.customOnDelete && (
        <Button
          variant="outline"
          size="icon"
          className={cn(
            "nodrag nopan bg-card hover:text-destructive-text absolute -top-3.5 right-3 h-7 w-7 opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
            // A finger has no hover, and must not hit a button that it cannot see.
            selected ? "pointer-coarse:-top-9 pointer-coarse:opacity-100" : "pointer-coarse:hidden",
          )}
          // Tab goes from node to node. The Delete key does the same as this button.
          tabIndex={selected ? undefined : -1}
          onClick={(e) => {
            e.stopPropagation()
            data.customOnDelete?.()
          }}
          aria-label="Delete node"
          title="Delete node"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      )}

      {type !== "end" && (
        <Handle
          type="source"
          position={Position.Right}
          id="output"
          className={cn(handleClasses, "!-right-2.5 cursor-crosshair")}
        />
      )}
      {type !== "end" && isOnlySelected && data.customOnAddNext && (
        <NodePicker label="Add the next node" isNextNode onPick={data.customOnAddNext}>
          <Button
            variant="outline"
            size="icon"
            className="nodrag nopan bg-card absolute -right-3.5 -bottom-4 z-40 h-7 w-7 pointer-coarse:-bottom-9"
            aria-label="Add the next node"
            title="Add the next node"
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </NodePicker>
      )}
    </div>
  )
}
