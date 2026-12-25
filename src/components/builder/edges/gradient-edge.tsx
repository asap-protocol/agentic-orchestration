"use client"

import { useContext, useState } from "react"
import { EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { BranchLabelInput } from "../branch-label-input"
import { ShownRunContext } from "../shown-run-context"

const DEFAULT_EDGE_COLOR = "var(--node-flow)"
const INTERACTION_WIDTH = 20

export function GradientEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  label,
  selected,
}: EdgeProps) {
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  })

  const sourceColor = (data?.sourceColor as string) ?? DEFAULT_EDGE_COLOR
  const targetColor = (data?.targetColor as string) ?? DEFAULT_EDGE_COLOR
  const gradientId = `gradient-${id}`
  const isRunning = useContext(ShownRunContext).activeConnectionId === id
  const [isNew] = useState(Boolean(data?.isNew))
  const onDelete = data?.onDelete as (() => void) | undefined
  /** Only a branch of a condition has it. */
  const onLabelChange = data?.onLabelChange as ((label: string) => void) | undefined
  const [isEditing, setIsEditing] = useState(Boolean(selected && onLabelChange && !label))

  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={sourceColor} />
          <stop offset="100%" stopColor={targetColor} />
        </linearGradient>
      </defs>
      <path
        d={path}
        fill="none"
        stroke="transparent"
        strokeWidth={INTERACTION_WIDTH}
        className="react-flow__edge-interaction"
      />
      <path
        d={path}
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth={selected ? 4 : 2}
        strokeDasharray={isRunning ? "8 4" : undefined}
        // The animation of a new line needs a length of 1.
        pathLength={isNew && !isRunning ? 1 : undefined}
        className={cn(
          "react-flow__edge-path",
          isRunning ? "animate-flow-dash" : isNew && "animate-draw-line",
        )}
      />
      {(label || selected || onLabelChange) && (
        <EdgeLabelRenderer>
          <div
            className={cn(
              "nodrag nopan pointer-events-auto absolute flex items-center gap-1",
              // Over the nodes, where React Flow gives 1000 to a selected one.
              (selected || isEditing) && "z-[1001]",
            )}
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {onLabelChange && isEditing ? (
              <BranchLabelInput
                autoFocus
                aria-label="Branch label"
                className="bg-card h-7 w-32 text-xs md:text-xs"
                label={label as string | undefined}
                onSave={onLabelChange}
                onBlur={() => setIsEditing(false)}
              />
            ) : onLabelChange ? (
              <button
                type="button"
                className={cn(
                  "bg-card hover:border-muted-foreground rounded-md border px-2 py-0.5 text-xs",
                  label ? "text-foreground" : "text-warning border-dashed",
                )}
                onClick={() => setIsEditing(true)}
              >
                {label || "Add label"}
              </button>
            ) : (
              label && (
                <span className="bg-card text-foreground rounded-md border px-2 py-0.5 text-xs">
                  {label}
                </span>
              )
            )}
            {(selected || isEditing) && onDelete && (
              <Button
                variant="outline"
                size="icon"
                className="bg-card hover:text-destructive-text h-7 w-7"
                // Keeps the focus in the label, so this button stays for the click.
                onMouseDown={(event) => event.preventDefault()}
                onClick={onDelete}
                aria-label="Delete connection"
                title="Delete connection"
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  )
}
