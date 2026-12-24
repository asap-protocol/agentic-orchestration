"use client"

import { type ReactNode, useState } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { NodeType } from "@/lib/workflow-types"
import { NodePicker } from "./node-picker"

interface NodeSidebarProps {
  onAddNode: (type: NodeType) => void
  /** Goes at the bottom. */
  children: ReactNode
}

export function NodeSidebar({ onAddNode, children }: NodeSidebarProps) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <div className="bg-card flex w-12 shrink-0 flex-col items-center border-r py-3">
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" size="icon-sm" aria-label="Add node" title="Add node">
            <Plus />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="right" align="start" className="p-0" aria-label="Add node">
          <NodePicker
            onPick={(type) => {
              onAddNode(type)
              setIsOpen(false)
            }}
            onDragEnd={() => setIsOpen(false)}
          />
        </PopoverContent>
      </Popover>
      {children}
    </div>
  )
}
