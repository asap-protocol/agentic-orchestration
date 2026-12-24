"use client"

import type { ReactNode } from "react"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { NodeType } from "@/lib/workflow-types"
import { NodePicker } from "./node-picker"

interface NodeSidebarProps {
  onAddNode: (type: NodeType) => void
  /** Goes at the bottom. */
  children: ReactNode
}

export function NodeSidebar({ onAddNode, children }: NodeSidebarProps) {
  return (
    <div className="bg-card flex w-12 shrink-0 flex-col items-center border-r py-3">
      <NodePicker label="Add node" onPick={onAddNode}>
        <Button variant="outline" size="icon-sm" aria-label="Add node" title="Add node">
          <Plus />
        </Button>
      </NodePicker>
      {children}
    </div>
  )
}
