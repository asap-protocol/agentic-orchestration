"use client"

import { useState } from "react"
import { History, X, Tag, Trash2, Calendar } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import type { Workflow, WorkflowVersion } from "@/lib/workflow-types"
import useSWR from "swr"
import { toast } from "sonner"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { fetchJson, jsonBody } from "@/lib/fetch-json"
import { safeFetch } from "./safe-fetch"

interface VersionHistoryPanelProps {
  workflow: Workflow
  isOpen: boolean
  onClose: () => void
  /** `isCurrentSaved`: some version already has the graph that the restore replaces. */
  onRestoreVersion: (version: WorkflowVersion, isCurrentSaved: boolean) => void
}

const graphOf = ({ nodes, connections }: Workflow | WorkflowVersion) =>
  JSON.stringify([nodes, connections])

export function VersionHistoryPanel({
  workflow,
  isOpen,
  onClose,
  onRestoreVersion,
}: VersionHistoryPanelProps) {
  const url = `/api/workflows/${workflow.id}/versions`
  const {
    data: versions,
    error,
    mutate,
  } = useSWR<WorkflowVersion[], Error>(isOpen ? url : null, fetchJson)
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null)
  const [versionToDelete, setVersionToDelete] = useState<WorkflowVersion | null>(null)
  const [tagInput, setTagInput] = useState("")

  const handleAddTag = async (versionNumber: number) => {
    const tag = tagInput.trim()
    if (!tag) return
    const init = jsonBody("PATCH", { tag })
    const response = await safeFetch("Could not add the tag", `${url}/${versionNumber}`, init)
    if (response.ok) setTagInput("")
    void mutate()
  }

  const handleDeleteVersion = async ({ name, version }: WorkflowVersion) => {
    const response = await safeFetch("Could not delete the version", `${url}/${version}`, {
      method: "DELETE",
    })
    if (response.ok) toast.success(`Deleted ${name}`)
    void mutate()
  }

  if (!isOpen) return null

  return (
    <div className="bg-card/95 border-border absolute inset-y-0 right-0 z-40 flex w-80 flex-col border-l backdrop-blur-md">
      <div className="border-border flex h-14 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2">
          <History className="text-muted-foreground h-4 w-4" />
          <h2 className="font-semibold">Version History</h2>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={onClose}
          aria-label="Close version history"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-3 p-4">
          {versions?.map((version) => (
            <div
              key={version.id}
              className={cn(
                "border-border hover:bg-accent/50 cursor-pointer space-y-2 rounded-lg border p-3 transition-colors",
                selectedVersionId === version.id && "ring-primary ring-2",
              )}
              onClick={() => setSelectedVersionId(version.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-sm font-medium">{version.name}</h3>
                  {version.description && (
                    <p className="text-muted-foreground mt-1 text-xs">{version.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    aria-label={`Restore version ${version.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      const isCurrentSaved = versions.some((v) => graphOf(v) === graphOf(workflow))
                      onRestoreVersion(version, isCurrentSaved)
                    }}
                  >
                    Restore
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive-text h-7 w-7"
                    aria-label={`Delete version ${version.name}`}
                    onClick={(e) => {
                      e.stopPropagation()
                      setVersionToDelete(version)
                    }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              <div className="text-muted-foreground flex items-center gap-2 text-xs">
                <Calendar className="h-3 w-3" />
                {new Date(version.createdAt).toLocaleDateString()}{" "}
                {new Date(version.createdAt).toLocaleTimeString()}
              </div>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground">{version.nodes.length} nodes</span>
                <span className="text-muted-foreground">•</span>
                <span className="text-muted-foreground">
                  {version.connections.length} connections
                </span>
              </div>

              {version.tags && version.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {version.tags.map((tag) => (
                    <span
                      key={tag}
                      className="bg-primary/10 text-primary-text flex items-center gap-1 rounded px-2 py-0.5 text-xs"
                    >
                      <Tag className="h-3 w-3" />
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {selectedVersionId === version.id && (
                <div className="border-border flex items-center gap-2 border-t pt-2">
                  <Input
                    placeholder="Add tag..."
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddTag(version.version)}
                    className="h-7 text-xs"
                    onClick={(e) => e.stopPropagation()}
                  />
                  <Button
                    size="sm"
                    className="h-7 text-xs"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleAddTag(version.version)
                    }}
                  >
                    Add
                  </Button>
                </div>
              )}
            </div>
          ))}

          {error && !versions && (
            <ErrorState
              title="Could not load the versions"
              error={error}
              onRetry={() => mutate()}
            />
          )}
          {versions?.length === 0 && (
            <EmptyState
              icon={History}
              title="No versions yet"
              description="A version is a copy of the workflow that you can restore later."
            />
          )}
        </div>
      </ScrollArea>

      <AlertDialog
        open={versionToDelete !== null}
        onOpenChange={(open) => !open && setVersionToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete version {versionToDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              The workflow on the canvas does not change. You cannot undo this.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => versionToDelete && handleDeleteVersion(versionToDelete)}
            >
              Delete version
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
