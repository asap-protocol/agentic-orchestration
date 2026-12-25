"use client"

import { useState } from "react"
import { History, X, Tag, Trash2, Calendar } from "lucide-react"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Badge } from "@/components/ui/badge"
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

const takeFocus = (panel: HTMLElement | null) => panel?.focus()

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
    <section
      ref={takeFocus}
      tabIndex={-1}
      aria-labelledby="version-history-title"
      className="bg-card animate-in slide-in-from-right duration-slow absolute inset-y-0 right-0 z-40 flex w-80 flex-col border-l ease-out outline-none"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || event.defaultPrevented) return
        event.preventDefault()
        onClose()
      }}
    >
      <div className="flex h-14 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2">
          <History className="text-muted-foreground h-4 w-4" />
          <h2 id="version-history-title" className="font-semibold">
            Version History
          </h2>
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
                "hover:bg-accent relative space-y-2 rounded-lg border p-3 transition-colors",
                selectedVersionId === version.id && "border-primary-text ring-primary-text ring-1",
              )}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-sm font-medium">
                    {/* Its area is the whole card. The other buttons lie over it. */}
                    <button
                      type="button"
                      className="after:focus-visible:ring-ring/40 text-left outline-none after:absolute after:inset-0 after:rounded-lg after:focus-visible:ring-2"
                      aria-expanded={selectedVersionId === version.id}
                      onClick={() => setSelectedVersionId(version.id)}
                    >
                      {version.name}
                    </button>
                  </h3>
                  {version.description && (
                    <p className="text-muted-foreground mt-1 text-xs">{version.description}</p>
                  )}
                </div>
                <div className="relative flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    aria-label={`Restore version ${version.name}`}
                    onClick={() => {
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
                    onClick={() => setVersionToDelete(version)}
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
                    <Badge key={tag} variant="secondary">
                      <Tag />
                      {tag}
                    </Badge>
                  ))}
                </div>
              )}

              {selectedVersionId === version.id && (
                <div className="relative flex items-center gap-2 border-t pt-2">
                  <Input
                    placeholder="Add tag..."
                    aria-label={`New tag of ${version.name}`}
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddTag(version.version)}
                    className="h-7 text-xs"
                  />
                  <Button
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => handleAddTag(version.version)}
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

      <ConfirmDialog
        title={versionToDelete && `Delete version ${versionToDelete.name}?`}
        description="The workflow on the canvas does not change. You cannot undo this."
        action="Delete version"
        onConfirm={() => versionToDelete && handleDeleteVersion(versionToDelete)}
        onClose={() => setVersionToDelete(null)}
      />
    </section>
  )
}
