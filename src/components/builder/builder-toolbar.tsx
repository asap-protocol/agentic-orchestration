"use client"

import type { ReactNode } from "react"
import { useReactFlow, useViewport } from "@xyflow/react"
import {
  ArrowDownUp,
  History,
  Maximize2,
  Play,
  Redo,
  Save,
  Undo,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { Button } from "@/components/ui/button"

interface BuilderToolbarProps {
  /** Left side: the name of the workflow. */
  children: ReactNode
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  isVersionHistoryOpen: boolean
  onToggleVersionHistory: () => void
  onSaveVersion: () => void
  isRunOpen: boolean
  onToggleRun: () => void
}

/** Spans the panels too, so an open panel never takes the space of Run and Save version. */
export function BuilderToolbar({
  children,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  isVersionHistoryOpen,
  onToggleVersionHistory,
  onSaveVersion,
  isRunOpen,
  onToggleRun,
}: BuilderToolbarProps) {
  return (
    <div
      className="border-border/80 bg-card flex h-14 shrink-0 items-center gap-1 border-b px-3"
      data-testid="builder-toolbar"
    >
      <div className="mr-auto flex min-w-0 items-center gap-3">{children}</div>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onUndo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo"
      >
        <Undo />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onRedo}
        disabled={!canRedo}
        aria-label="Redo"
        title="Redo"
      >
        <Redo />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onToggleVersionHistory}
        aria-expanded={isVersionHistoryOpen}
        aria-label="Version history"
        title="Version history"
      >
        <History />
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="ml-1"
        onClick={onSaveVersion}
        aria-label="Save version"
        title="Save version"
      >
        <Save />
        <span className="hidden sm:inline">Save version</span>
      </Button>
      <Button size="sm" className="ml-1" onClick={onToggleRun} aria-expanded={isRunOpen}>
        <Play />
        Run
      </Button>
    </div>
  )
}

/** Goes inside the canvas, at the bottom left. */
export function CanvasControls({ onAutoLayout }: { onAutoLayout: () => void }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow()
  const { zoom } = useViewport()
  const controls = [
    { label: "Zoom in", icon: ZoomIn, onClick: () => zoomIn() },
    { label: "Zoom out", icon: ZoomOut, onClick: () => zoomOut() },
    { label: "Fit view", icon: Maximize2, onClick: () => fitView({ padding: 0.2 }) },
    { label: "Auto layout", icon: ArrowDownUp, onClick: onAutoLayout },
  ]
  return (
    <div className="border-border/80 bg-card absolute bottom-4 left-4 z-10 flex flex-col items-center rounded-lg border p-1">
      {controls.map(({ label, icon: Icon, onClick }) => (
        <Button
          key={label}
          variant="ghost"
          size="icon-sm"
          onClick={onClick}
          aria-label={label}
          title={label}
        >
          <Icon />
        </Button>
      ))}
      <span className="text-muted-foreground py-1 text-xs tabular-nums select-none">
        {Math.round(zoom * 100)}%
      </span>
    </div>
  )
}
