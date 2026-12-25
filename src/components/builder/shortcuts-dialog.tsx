"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { SHORTCUTS } from "./hooks/use-builder-shortcuts"

const ON_THE_CANVAS = [
  { keys: "Drag", label: "Move the canvas" },
  { keys: "⇧Drag", label: "Select an area" },
  { keys: "Tab", label: "Go to the next node" },
  { keys: "Enter", label: "Select the node, then edit it" },
  { keys: "Arrows", label: "Move the selected node" },
]

interface ShortcutsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Shortcuts</DialogTitle>
          <DialogDescription>On Windows and Linux, use Ctrl in place of ⌘.</DialogDescription>
        </DialogHeader>
        <dl className="gap-x-10 text-sm sm:columns-2">
          {[...ON_THE_CANVAS, ...Object.values(SHORTCUTS)].map(({ keys, label }) => (
            <div key={label} className="flex items-center justify-between gap-4 py-1.5">
              <dt>{label}</dt>
              <dd>
                <kbd className="text-muted-foreground font-mono text-xs">{keys}</kbd>
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}
