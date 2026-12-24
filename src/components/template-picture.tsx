import { NODE_TYPES } from "@/components/builder/node-types"
import { NODE_SIZE } from "@/lib/auto-layout"
import { templateGraph } from "@/lib/template-graph"
import type { WorkflowTemplate } from "@/lib/workflow-templates"

const { width, height } = NODE_SIZE
const MARGIN = 8

/** The canvas of a template, very small. The color of a square says the type of the step. */
export function TemplatePicture({ template }: { template: WorkflowTemplate }) {
  const { nodes, connections } = templateGraph(template)
  const right = Math.max(...nodes.map(({ position }) => position.x)) + width
  const bottom = Math.max(...nodes.map(({ position }) => position.y)) + height
  const positionOf = (nodeId: string) => nodes.find(({ id }) => id === nodeId)!.position

  return (
    <svg
      role="img"
      aria-label={`Steps: ${nodes.map(({ data }) => data.label).join(", ")}`}
      viewBox={`${-MARGIN} ${-MARGIN} ${right + 2 * MARGIN} ${bottom + 2 * MARGIN}`}
      className="bg-background h-32 w-full rounded-md border p-4"
    >
      {connections.map(({ id, sourceId, targetId }) => {
        const from = positionOf(sourceId)
        const to = positionOf(targetId)
        const [x1, y1, x2, y2] = [from.x + width, from.y + height / 2, to.x, to.y + height / 2]
        const middle = (x1 + x2) / 2
        return (
          <path
            key={id}
            d={`M${x1},${y1} C${middle},${y1} ${middle},${y2} ${x2},${y2}`}
            className="stroke-muted-foreground fill-none"
            strokeWidth={5}
          />
        )
      })}
      {nodes.map(({ id, type, position: { x, y } }) => (
        <g key={id}>
          <rect
            x={x}
            y={y}
            width={width}
            height={height}
            rx={14}
            className="fill-card stroke-muted-foreground"
            strokeWidth={4}
          />
          <rect
            x={x + 14}
            y={y + 14}
            width={height - 28}
            height={height - 28}
            rx={8}
            style={{ fill: `var(--${NODE_TYPES[type].colorToken})` }}
          />
          <rect
            x={x + 66}
            y={y + height / 2 - 6}
            width={width - 96}
            height={12}
            rx={6}
            className="fill-muted-foreground"
          />
        </g>
      ))}
    </svg>
  )
}
