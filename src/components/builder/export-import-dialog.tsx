"use client"

import { useState } from "react"
import { Download, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { safeFetch } from "./safe-fetch"
import type { Workflow } from "@/lib/workflow-types"

interface ExportImportDialogProps {
  workflowId: string
  onImportSuccess: (newWorkflow?: Workflow) => void
}

export function ExportImportDialog({ workflowId, onImportSuccess }: ExportImportDialogProps) {
  const [showImport, setShowImport] = useState(false)
  const [importData, setImportData] = useState("")

  const handleExport = async () => {
    const response = await safeFetch(
      "Could not export the workflow",
      `/api/workflows/${workflowId}/export`,
    )
    if (response.ok) {
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download =
        response.headers.get("Content-Disposition")?.split("filename=")[1]?.replace(/"/g, "") ||
        "workflow.json"
      a.click()
      window.URL.revokeObjectURL(url)
      toast.success("Workflow exported")
    }
  }

  const handleImport = async () => {
    const response = await safeFetch("Could not import the workflow", "/api/workflows/import", {
      method: "POST",
      body: importData,
    })

    if (response.ok) {
      const newWorkflow = await response.json()
      toast.success("Workflow imported")
      setShowImport(false)
      setImportData("")
      onImportSuccess(newWorkflow)
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="hover:bg-accent h-8 gap-2"
        onClick={handleExport}
      >
        <Download className="h-3.5 w-3.5" />
        Export
      </Button>
      <Button
        variant="ghost"
        size="sm"
        className="hover:bg-accent h-8 gap-2"
        onClick={() => setShowImport(true)}
      >
        <Upload className="h-3.5 w-3.5" />
        Import
      </Button>

      <Dialog open={showImport} onOpenChange={setShowImport}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import Workflow</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Textarea
              placeholder="Paste your workflow JSON here..."
              className="border-border/80 bg-background/70 min-h-[300px] font-mono text-sm"
              value={importData}
              onChange={(e) => setImportData(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowImport(false)}>
                Cancel
              </Button>
              <Button onClick={handleImport}>Import</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
