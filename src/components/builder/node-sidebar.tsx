"use client"

import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { SIMULATED_STEPS, type NodeType } from "@/lib/workflow-types"
import { StatusBadge } from "@/components/ui/status-badge"
import { useState, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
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
        "border-border/80 bg-card/90 relative z-40 border-r backdrop-blur-md transition-all duration-300",
        isOpen ? "w-72" : "w-0",
      )}
    >
      <Button
        variant="outline"
        size="icon"
        className={cn(
          "border-border/80 bg-card text-muted-foreground absolute top-4 -right-4 z-50 h-8 w-8 rounded-full border",
          "hover:text-foreground transition-all duration-300 hover:scale-110",
        )}
        onClick={onToggle}
        aria-label={isOpen ? "Close node sidebar" : "Open node sidebar"}
      >
        {isOpen ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
      </Button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="flex h-full flex-col"
          >
            <div className="border-border/80 border-b p-5">
              <h2 className="mb-4 text-lg leading-snug font-semibold tracking-tight">Add Nodes</h2>
              <div className="group relative">
                <Search className="text-muted-foreground group-focus-within:text-primary-text absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 transition-colors" />
                <Input
                  placeholder="Search nodes..."
                  className="border-border/80 bg-background/70 placeholder:text-muted-foreground/50 h-10 rounded-xl pl-9 text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  aria-label="Search nodes"
                />
              </div>
            </div>

            <div className="flex-1 space-y-8 overflow-y-auto p-5">
              {filteredCategories.map((category) => (
                <div key={category.name}>
                  <h3 className="text-muted-foreground/70 mb-3 pl-1 text-[11px] font-semibold tracking-widest uppercase">
                    {category.name}
                  </h3>
                  <div className="space-y-2.5">
                    {category.types.map((type, i) => {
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
                          <motion.button
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              delay: i * 0.05,
                              type: "spring",
                              stiffness: 300,
                              damping: 24,
                            }}
                            className={cn(
                              "flex w-full items-center gap-3 rounded-xl px-3.5 py-3 transition-colors duration-300 ease-out",
                              "border-border/80 border",
                              "bg-background/70 hover:bg-accent/40",
                              "cursor-grab active:cursor-grabbing",
                            )}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            onClick={() => onAddNode(type)}
                          >
                            <NodeIcon type={type} />
                            <div className="min-w-0 flex-1 text-left">
                              <span className="text-foreground flex items-center gap-2 text-sm font-medium tracking-tight">
                                {label}
                                {SIMULATED_STEPS[type] && <StatusBadge status="simulated" />}
                              </span>
                              <span className="text-muted-foreground/70 mt-0.5 block truncate text-[11px]">
                                {description}
                              </span>
                            </div>
                          </motion.button>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-border/80 bg-background/70 border-t p-5">
              <p className="text-muted-foreground/60 text-[11px] leading-relaxed font-light">
                Click to add at center, or drag to drop at a specific position. Connect nodes by
                dragging from output to input handles.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
