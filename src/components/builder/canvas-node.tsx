"use client"

import { useState, useEffect } from "react"
import { Trash2 } from "lucide-react"
import { Handle, Position, type NodeProps, type Node } from "@xyflow/react"
import { cn } from "@/lib/utils"
import { SIMULATED_STEPS, type NodeType, type NodeData } from "@/lib/workflow-types"
import { modelName } from "@/lib/models"
import { StatusBadge } from "@/components/ui/status-badge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { motion } from "framer-motion"
import { NodeIcon } from "./node-icon"

export type WorkflowNodeData = NodeData & { isHighlighted?: boolean; customOnDelete?: () => void }
export type WorkflowNodeType = Node<WorkflowNodeData, NodeType>

export type WorkflowNodeProps = NodeProps<WorkflowNodeType>

export function CanvasNode({ data, selected, type: nodeTypeProp }: WorkflowNodeProps) {
  const [isHovered, setIsHovered] = useState(false)
  const [hasMounted, setHasMounted] = useState(false)
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setHasMounted(true)
  }, [])
  /* eslint-enable react-hooks/set-state-in-effect */
  const nodeType = (nodeTypeProp ?? "agent") as NodeType

  const handleDelete = () => data?.customOnDelete?.()
  const isHighlighted = data?.isHighlighted ?? false

  return (
    <motion.div
      initial={hasMounted ? false : { opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
      className={cn(
        "bg-card w-[320px] rounded-lg border transition-[border-color,box-shadow]",
        !selected && "hover:border-muted-foreground",
        (selected || isHighlighted) && "border-primary-text ring-primary-text",
        selected && "z-10 ring-1",
        isHighlighted && "ring-2",
        "cursor-grab active:cursor-grabbing",
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {nodeType !== "start" && (
        <Handle
          type="target"
          position={Position.Left}
          id="input"
          className={cn(
            "!bg-background !-left-2.5 !z-30 !h-5 !w-5 !rounded-full !border-[3px] !transition-colors",
            selected || isHovered ? "!border-primary-text" : "!border-muted-foreground",
          )}
        />
      )}

      <div className="relative overflow-hidden rounded-lg p-4">
        <div className="group flex items-start gap-3">
          <NodeIcon type={nodeType} />

          <div className="min-w-0 flex-1 pt-0.5">
            <div className="mb-1 flex items-center gap-2">
              <h3 className="text-foreground truncate text-sm font-medium tracking-tight">
                {data?.label ?? "Node"}
              </h3>
              {SIMULATED_STEPS[nodeType] && <StatusBadge status="simulated" />}
            </div>
            {data?.description && (
              <p className="text-muted-foreground mt-1 line-clamp-2 text-xs">{data.description}</p>
            )}
          </div>

          <div className="absolute top-3 right-3 opacity-0 transition-opacity group-hover:opacity-100">
            {(selected || isHovered) && (
              <Button
                variant="ghost"
                size="icon"
                className="nodrag nopan border-border bg-card text-muted-foreground hover:border-destructive hover:bg-destructive hover:text-destructive-foreground h-7 w-7 rounded-full"
                onClick={(e) => {
                  e.stopPropagation()
                  handleDelete()
                }}
                aria-label="Delete node"
                title="Delete node"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {nodeType === "agent" && data?.model && (
          <div className="mt-4 flex items-center gap-2 pt-1">
            <Badge variant="secondary">{modelName(data.model)}</Badge>
            {data.tools && data.tools.length > 0 && (
              <Badge variant="secondary">
                {data.tools.length} tool{data.tools.length !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>
        )}

        {nodeType === "guardrail" && data?.guardrailType && (
          <div className="mt-4 pt-1">
            <Badge variant="secondary">{data.guardrailType}</Badge>
          </div>
        )}

        {nodeType === "condition" && data?.condition && (
          <div className="mt-4 pt-1">
            <div className="bg-muted text-muted-foreground rounded-md px-3 py-2 font-mono text-xs">
              {data.condition}
            </div>
          </div>
        )}
      </div>

      {nodeType !== "end" && (
        <Handle
          type="source"
          position={Position.Right}
          id="output"
          className={cn(
            "!bg-background !-right-2.5 !z-30 !h-5 !w-5 !rounded-full !border-[3px] !transition-colors",
            selected || isHovered ? "!border-primary-text" : "!border-muted-foreground",
            "cursor-crosshair",
          )}
        />
      )}
    </motion.div>
  )
}
