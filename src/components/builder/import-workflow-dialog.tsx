"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { safeFetch } from "./safe-fetch"
import type { Workflow } from "@/lib/workflow-types"

interface ImportWorkflowDialogProps {
  open: boolean
  onClose: () => void
  onImported: (workflow: Workflow) => void
}

export function ImportWorkflowDialog({ open, onClose, onImported }: ImportWorkflowDialogProps) {
  const [importData, setImportData] = useState("")

  const handleImport = async () => {
    const response = await safeFetch("Could not import the workflow", "/api/workflows/import", {
      method: "POST",
      body: importData,
    })

    if (response.ok) {
      const workflow = await response.json()
      toast.success("Workflow imported")
      setImportData("")
      onClose()
      onImported(workflow)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-2xl" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Import workflow</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Textarea
            placeholder="Paste your workflow JSON here..."
            aria-label="Workflow JSON"
            className="border-border/80 bg-background/70 max-h-[50vh] min-h-[300px] font-mono text-sm"
            value={importData}
            onChange={(e) => setImportData(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={handleImport} disabled={!importData.trim()}>
              Import
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
