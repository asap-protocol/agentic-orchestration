"use client"

import type { ComponentProps } from "react"
import {
  ArrowDownUp,
  ClipboardPaste,
  Copy,
  CornerDownLeft,
  Frame,
  Layers,
  Spline,
  Trash2,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { WorkflowNode } from "@/lib/workflow-types"
import { focusNode } from "./focus-node"

interface MenuProps {
  /** A point of the window. */
  position: { x: number; y: number }
  onClose: () => void
}

/**
 * A menu at a point. It is a DropdownMenu, because the Radix ContextMenu cannot open from the
 * keyboard at a point of our choice.
 */
function MenuAt({
  position,
  onClose,
  ...props
}: MenuProps & ComponentProps<typeof DropdownMenuContent>) {
  return (
    <DropdownMenu open onOpenChange={(open) => !open && onClose()}>
      <DropdownMenuTrigger asChild>
        <div
          className="pointer-events-none fixed size-px"
          style={{ top: position.y, left: position.x }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="start" {...props} />
    </DropdownMenu>
  )
}

interface NodeContextMenuProps extends MenuProps {
  node: WorkflowNode
  /** The nodes that can come next, with the number of their step. */
  connectTargets: { node: WorkflowNode; step: number }[]
  frames: WorkflowNode[]
  onConnect: (targetId: string) => void
  onDuplicate: () => void
  onCopy: () => void
  onDelete: () => void
  onAssignToFrame: (frameId: string) => void
  onRemoveFromFrame: () => void
}

export function NodeContextMenu({
  node,
  connectTargets,
  frames,
  onConnect,
  onDuplicate,
  onCopy,
  onDelete,
  onAssignToFrame,
  onRemoveFromFrame,
  ...menu
}: NodeContextMenuProps) {
  return (
    <MenuAt
      {...menu}
      onCloseAutoFocus={(event) => {
        event.preventDefault()
        if (document.activeElement === document.body) focusNode(node.id)
      }}
    >
      {connectTargets.length > 0 && (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Spline className="h-4 w-4" />
            Connect to…
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-w-72">
            {connectTargets.map(({ node: target, step }) => (
              <DropdownMenuItem key={target.id} onSelect={() => onConnect(target.id)}>
                <span className="truncate">{target.data.label}</span>
                <span className="text-muted-foreground ml-auto shrink-0 pl-4 text-xs">
                  Step {step}
                </span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )}
      <DropdownMenuItem onSelect={onDuplicate}>
        <Layers className="h-4 w-4" />
        Duplicate
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onCopy}>
        <Copy className="h-4 w-4" />
        Copy
      </DropdownMenuItem>
      {node.type !== "frame" && frames.length > 0 && (
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Frame className="h-4 w-4" />
            Add to frame
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            {frames.map((frame) => (
              <DropdownMenuItem key={frame.id} onSelect={() => onAssignToFrame(frame.id)}>
                {frame.data.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      )}
      {node.type !== "frame" && node.parentId && (
        <DropdownMenuItem onSelect={onRemoveFromFrame}>
          <CornerDownLeft className="h-4 w-4" />
          Remove from frame
        </DropdownMenuItem>
      )}
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onDelete} variant="destructive">
        <Trash2 className="h-4 w-4" />
        Delete
      </DropdownMenuItem>
    </MenuAt>
  )
}

interface PaneContextMenuProps extends MenuProps {
  onPaste: () => void
  onAutoLayout: () => void
  onAddFrame: () => void
}

export function PaneContextMenu({
  onPaste,
  onAutoLayout,
  onAddFrame,
  ...menu
}: PaneContextMenuProps) {
  return (
    <MenuAt {...menu}>
      <DropdownMenuItem onSelect={onPaste}>
        <ClipboardPaste className="h-4 w-4" />
        Paste
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={onAutoLayout}>
        <ArrowDownUp className="h-4 w-4" />
        Auto Layout
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={onAddFrame}>
        <Frame className="h-4 w-4" />
        Add Frame
      </DropdownMenuItem>
    </MenuAt>
  )
}
