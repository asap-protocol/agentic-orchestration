"use client"

import { useState } from "react"
import { Bot, LayoutTemplate, Upload } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import type { Workflow } from "@/lib/workflow-types"
import { ImportWorkflowDialog } from "./import-workflow-dialog"

interface EmptyCanvasProps {
  canEdit: boolean
  onStartWithAgent: () => void
  onImported: (workflow: Workflow) => void
}

/** Lies over a workflow without nodes. A drop and a right click go through to the canvas. */
export function EmptyCanvas({ canEdit, onStartWithAgent, onImported }: EmptyCanvasProps) {
  const [isImporting, setIsImporting] = useState(false)
  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex">
      <Empty>
        <EmptyHeader>
          <EmptyTitle>
            <h2 className="text-lg font-semibold">This workflow is empty</h2>
          </EmptyTitle>
          <EmptyDescription>
            {canEdit
              ? "Choose how to start. You can also add one node at a time with +."
              : "Choose how to start."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent className="pointer-events-auto max-w-none flex-row flex-wrap justify-center">
          {canEdit && (
            <Button variant="outline" onClick={onStartWithAgent}>
              <Bot />
              Start with an agent
            </Button>
          )}
          <Button variant="outline" asChild>
            <Link href="/templates">
              <LayoutTemplate />
              Use a template
            </Link>
          </Button>
          <Button variant="outline" onClick={() => setIsImporting(true)}>
            <Upload />
            Import
          </Button>
        </EmptyContent>
      </Empty>
      <ImportWorkflowDialog
        open={isImporting}
        onClose={() => setIsImporting(false)}
        onImported={onImported}
      />
    </div>
  )
}
