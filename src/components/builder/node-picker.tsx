"use client"

import { StatusBadge } from "@/components/ui/status-badge"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { SIMULATED_STEPS, type NodeType } from "@/lib/workflow-types"
import { NodeIcon } from "./node-icon"
import { NODE_TYPES } from "./node-types"

const NODE_CATEGORIES: { name: string; types: NodeType[] }[] = [
  { name: "Flow", types: ["start", "end"] },
  { name: "Core", types: ["agent", "condition"] },
  { name: "Safety", types: ["guardrail", "user-approval"] },
  { name: "Integrations", types: ["mcp", "file-search"] },
]

interface NodePickerProps {
  onPick: (type: NodeType) => void
  /** The new node comes after another one, so it cannot be a Start. */
  isNextNode?: boolean
  /** The user dropped a node of the list on the canvas, or gave up. */
  onDragEnd?: () => void
}

/** The list of node types, for a popover. A click picks a type, and a drag puts it on the canvas. */
export function NodePicker({ onPick, isNextNode, onDragEnd }: NodePickerProps) {
  return (
    <Command>
      <CommandInput placeholder="Search nodes..." />
      <CommandList className="max-h-[min(36rem,75vh)]">
        <CommandEmpty>No node has this name.</CommandEmpty>
        {NODE_CATEGORIES.map(({ name, types }) => (
          <CommandGroup key={name} heading={name}>
            {types.map((type) => {
              if (isNextNode && type === "start") return null
              const { label, description } = NODE_TYPES[type]
              return (
                <CommandItem
                  key={type}
                  value={label}
                  keywords={[description]}
                  onSelect={() => onPick(type)}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData("application/json", JSON.stringify({ type }))
                    event.dataTransfer.effectAllowed = "move"
                  }}
                  onDragEnd={onDragEnd}
                  className="cursor-grab gap-3 active:cursor-grabbing"
                >
                  <NodeIcon type={type} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-medium">
                      {label}
                      {SIMULATED_STEPS[type] && <StatusBadge status="simulated" />}
                    </span>
                    <span className="text-muted-foreground block truncate text-xs">
                      {description}
                    </span>
                  </span>
                </CommandItem>
              )
            })}
          </CommandGroup>
        ))}
      </CommandList>
    </Command>
  )
}
