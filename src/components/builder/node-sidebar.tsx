"use client"

import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { SIMULATED_STEPS, type NodeType } from "@/lib/workflow-types"
import { StatusBadge } from "@/components/ui/status-badge"
import { useState, useMemo } from "react"
import { NodeIcon } from "./node-icon"
import { NODE_TYPES } from "./node-types"

interface NodeSidebarProps {
  isOpen: boolean
  onToggle: () => void
  onAddNode: (type: NodeType) => void
}

const NODE_CATEGORIES: { name: string; types: NodeType[] }[] = [
  { name: "Flow", types: ["start", "end"] },
  { name: "Core", types: ["agent", "condition"] },
  { name: "Safety", types: ["guardrail", "user-approval"] },
  { name: "Integrations", types: ["mcp", "file-search"] },
]

export function NodeSidebar({ isOpen, onToggle, onAddNode }: NodeSidebarProps) {
  const [search, setSearch] = useState("")

  const searchLower = search.toLowerCase()
  const filteredCategories = useMemo(
    () =>
      NODE_CATEGORIES.map((category) => ({
        ...category,
        types: category.types.filter((type) =>
          NODE_TYPES[type].label.toLowerCase().includes(searchLower),
        ),
      })).filter((category) => category.types.length > 0),
    [searchLower],
  )

  return (
    <div
      className={cn(
        "bg-card duration-slow relative z-40 border-r transition-[width]",
        isOpen ? "w-72" : "w-0",
      )}
    >
      <Button
        variant="outline"
        size="icon"
        className="bg-card text-muted-foreground absolute top-4 -right-4 z-50 h-8 w-8 rounded-full"
        onClick={onToggle}
        aria-label={isOpen ? "Close node sidebar" : "Open node sidebar"}
      >
        {isOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </Button>

      {isOpen && (
        <div className="animate-in fade-in duration-slow flex h-full flex-col ease-out">
          <div className="border-b p-4">
            <h2 className="mb-3 font-semibold">Add Nodes</h2>
            <div className="relative">
              <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
              <Input
                placeholder="Search nodes..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search nodes"
              />
            </div>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto p-4">
            {filteredCategories.map((category) => (
              <div key={category.name}>
                <h3 className="text-muted-foreground mb-2 text-xs font-medium">{category.name}</h3>
                <div className="space-y-2">
                  {category.types.map((type) => {
                    const { label, description } = NODE_TYPES[type]
                    return (
                      <div
                        key={type}
                        draggable
                        onDragStart={(e: React.DragEvent) => {
                          e.dataTransfer.setData(
                            "application/json",
                            JSON.stringify({ type, label }),
                          )
                          e.dataTransfer.effectAllowed = "move"
                        }}
                      >
                        <button
                          type="button"
                          className="bg-background hover:bg-accent flex w-full cursor-grab items-center gap-2.5 rounded-md border px-3 py-2.5 transition-colors active:cursor-grabbing"
                          onClick={() => onAddNode(type)}
                        >
                          <NodeIcon type={type} />
                          <span className="min-w-0 flex-1 text-left">
                            <span className="flex flex-wrap items-center gap-x-1.5 text-sm font-medium">
                              {label}
                              {SIMULATED_STEPS[type] && <StatusBadge status="simulated" />}
                            </span>
                            <span className="text-muted-foreground mt-0.5 block truncate text-xs">
                              {description}
                            </span>
                          </span>
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <p className="text-muted-foreground border-t p-4 text-xs">
            Click to add at center, or drag to drop at a specific position. Connect nodes by
            dragging from output to input handles.
          </p>
        </div>
      )}
    </div>
  )
}
