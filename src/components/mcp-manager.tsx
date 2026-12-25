"use client"

import { useState } from "react"
import { format } from "date-fns"
import useSWR from "swr"
import { toast } from "sonner"
import { ChevronRight, Info, Plus, Server, Trash2 } from "lucide-react"
import { fetchJson } from "@/lib/fetch-json"
import type { MCPServer } from "@/lib/mcp-types"
import { PageFrame } from "@/components/page-frame"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { AddMCPServerDialog } from "./add-mcp-server-dialog"

export function MCPManager() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [removing, setRemoving] = useState<MCPServer | null>(null)

  const { data: servers, error, mutate } = useSWR<MCPServer[], Error>("/api/mcp/servers", fetchJson)

  const remove = async (server: MCPServer) => {
    try {
      await fetchJson(`/api/mcp/servers/${server.id}`, { method: "DELETE" })
      toast.success(`Removed ${server.name}`)
      await mutate()
    } catch (err) {
      toast.error(`Could not remove ${server.name}`, { description: (err as Error).message })
    }
  }

  return (
    <PageFrame
      title="MCP servers"
      description="Servers that offer tools with the Model Context Protocol"
      actions={
        <Button onClick={() => setDialogOpen(true)}>
          <Plus />
          Add MCP server
        </Button>
      }
    >
      <Alert role="note">
        <Info />
        <AlertTitle>Workflows do not use these servers yet</AlertTitle>
        <AlertDescription>
          You can add a server and see its tools. The MCP step of a workflow is simulated.
        </AlertDescription>
      </Alert>

      {servers?.length === 0 ? (
        <EmptyState
          icon={Server}
          title="No MCP servers"
          description="Add a server to see its tools."
          actionLabel="Add MCP server"
          onAction={() => setDialogOpen(true)}
        />
      ) : servers ? (
        <ul className="space-y-4">
          {servers.map((server) => (
            <li key={server.id}>
              <ServerCard server={server} onRemove={() => setRemoving(server)} />
            </li>
          ))}
        </ul>
      ) : error ? (
        <ErrorState
          title="Could not load your MCP servers"
          error={error}
          onRetry={() => mutate()}
        />
      ) : (
        <div className="space-y-4">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
      )}

      <AddMCPServerDialog open={dialogOpen} onOpenChange={setDialogOpen} onAdded={() => mutate()} />

      <ConfirmDialog
        title={removing && `Remove ${removing.name}?`}
        description="The server leaves this list. No workflow uses it, and the server itself does not change."
        action="Remove server"
        onConfirm={() => removing && remove(removing)}
        onClose={() => setRemoving(null)}
      />
    </PageFrame>
  )
}

function ServerCard({ server, onRemove }: { server: MCPServer; onRemove: () => void }) {
  const { name, url, tools, createdAt } = server
  return (
    <Card className="gap-3 p-4">
      <div className="flex items-start gap-3">
        <div className="bg-muted text-muted-foreground rounded-md p-2">
          <Server className="h-5 w-5" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{name}</h2>
          <p className="text-muted-foreground text-sm break-all">{url}</p>
          <p className="text-muted-foreground mt-1 text-xs">
            Last contact: {format(new Date(createdAt), "PPp")}, when you added it
          </p>
        </div>
        <Button variant="ghost" size="icon" aria-label={`Remove ${name}`} onClick={onRemove}>
          <Trash2 className="text-destructive-text h-4 w-4" />
        </Button>
      </div>
      {tools.length === 0 ? (
        <p className="text-muted-foreground text-sm">The server has no tools.</p>
      ) : (
        <details className="group">
          <summary className="focus-visible:ring-ring/40 flex w-fit cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm font-medium outline-none focus-visible:ring-2 [&::-webkit-details-marker]:hidden">
            <ChevronRight className="size-4 group-open:rotate-90 motion-safe:transition-transform" />
            {tools.length === 1 ? "1 tool" : `${tools.length} tools`}
          </summary>
          <ul className="mt-3 divide-y border-t">
            {tools.map((tool) => (
              <li key={tool.name} className="space-y-1 py-3">
                <p className="font-mono text-sm break-all">{tool.name}</p>
                <p className="text-muted-foreground text-sm">{tool.description}</p>
                <p className="text-muted-foreground text-xs break-words">
                  Inputs:{" "}
                  {Object.keys((tool.inputSchema?.properties as object) ?? {}).join(", ") || "none"}
                </p>
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  )
}
