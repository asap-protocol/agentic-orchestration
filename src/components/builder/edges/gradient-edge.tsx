"use client"

import { EdgeLabelRenderer, getBezierPath, type EdgeProps } from "@xyflow/react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { WORKFLOW_EDGE_SOURCE, WORKFLOW_EDGE_TARGET } from "@/lib/design-tokens"

const DEFAULT_SOURCE_COLOR = WORKFLOW_EDGE_SOURCE
const DEFAULT_TARGET_COLOR = WORKFLOW_EDGE_TARGET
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

  const sourceColor = (data?.sourceColor as string) ?? DEFAULT_SOURCE_COLOR
  const targetColor = (data?.targetColor as string) ?? DEFAULT_TARGET_COLOR
  const gradientId = `gradient-${id}`
  const onDelete = data?.onDelete as (() => void) | undefined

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
        className="react-flow__edge-path"
      />
      {(label || selected) && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan pointer-events-auto absolute flex items-center gap-1"
            style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          >
            {label && (
              <span className="border-border bg-card text-foreground rounded-lg border px-2 py-0.5 text-xs">
                {label}
              </span>
            )}
            {selected && onDelete && (
              <Button
                variant="outline"
                size="icon"
                className="bg-card hover:text-destructive-text h-7 w-7 rounded-lg"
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
