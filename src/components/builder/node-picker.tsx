"use client"

import { type ReactNode, useState } from "react"
import { StatusBadge } from "@/components/ui/status-badge"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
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
  label: string
  onPick: (type: NodeType) => void
  /** The new node comes after another one, so it cannot be a Start. */
  isNextNode?: boolean
  /** The button that opens the list. */
  children: ReactNode
}

/** The list of node types. A click picks a type, and a drag puts it on the canvas. */
export function NodePicker({ label, onPick, isNextNode, children }: NodePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side="right"
        align="start"
        className="p-0"
        aria-label={label}
        // The new node has the focus already.
        onCloseAutoFocus={(event) =>
          document.activeElement !== document.body && event.preventDefault()
        }
      >
        <Command>
          <CommandInput placeholder="Search nodes..." />
          <CommandList className="max-h-[min(36rem,75vh)]">
            <CommandEmpty>No node has this name.</CommandEmpty>
            {NODE_CATEGORIES.map(({ name, types }) => (
              <CommandGroup key={name} heading={name}>
                {types.map((type) => {
                  if (isNextNode && type === "start") return null
                  const { label: typeLabel, description } = NODE_TYPES[type]
                  return (
                    <CommandItem
                      key={type}
                      value={typeLabel}
                      keywords={[description]}
                      onSelect={() => {
                        onPick(type)
                        setIsOpen(false)
                      }}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("application/json", JSON.stringify({ type }))
                        event.dataTransfer.effectAllowed = "move"
                      }}
                      onDragEnd={() => setIsOpen(false)}
                      className="cursor-grab gap-3 active:cursor-grabbing"
                    >
                      <NodeIcon type={type} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 font-medium">
                          {typeLabel}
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
      </PopoverContent>
    </Popover>
  )
}
