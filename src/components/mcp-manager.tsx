"use client"

import { useState } from "react"
import useSWR from "swr"
import { toast } from "sonner"
import { fetchJson } from "@/lib/fetch-json"
import { cn } from "@/lib/utils"
import type { MCPServer } from "@/lib/mcp-types"
import { PageFrame } from "@/components/page-frame"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { Plus, Server, Trash2, RefreshCw } from "lucide-react"
import { AddMCPServerDialog } from "./add-mcp-server-dialog"
import { MCPToolsList } from "./mcp-tools-list"

export function MCPManager() {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const {
    data: servers = [],
    error,
    isLoading: serversLoading,
    mutate: mutateServers,
  } = useSWR<MCPServer[]>("/api/mcp/servers", fetchJson)
  const selectedServer = servers.find((server) => server.id === selectedId)

  const handleDeleteServer = async (server: MCPServer) => {
    if (!confirm(`Remove the MCP server "${server.name}"?`)) return

    try {
      await fetchJson(`/api/mcp/servers/${server.id}`, { method: "DELETE" })
      await mutateServers()
    } catch (err) {
      toast.error(`Could not remove ${server.name}`, { description: (err as Error).message })
    }
  }

  return (
    <PageFrame
      title="MCP servers"
      description="Manage Model Context Protocol servers and their capabilities"
      actions={
        <>
          <Button variant="outline" onClick={() => mutateServers()}>
            <RefreshCw />
            Refresh
          </Button>
          <Button onClick={() => setDialogOpen(true)}>
            <Plus />
            Add MCP Server
          </Button>
        </>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Connected Servers</h2>
          {serversLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-lg" />
              ))}
            </div>
          ) : error && servers.length === 0 ? (
            <ErrorState
              title="Could not load your MCP servers"
              error={error}
              onRetry={() => mutateServers()}
            />
          ) : servers.length === 0 ? (
            <EmptyState
              icon={Server}
              title="No MCP servers"
              description="Add an MCP server to extend agent capabilities."
              actionLabel="Add MCP Server"
              onAction={() => setDialogOpen(true)}
            />
          ) : (
            servers.map((server) => {
              const isSelected = selectedId === server.id

              return (
                <Card
                  key={server.id}
                  className={cn(
                    "cursor-pointer p-4 transition-colors",
                    isSelected ? "border-primary-text" : "hover:bg-accent",
                  )}
                  onClick={() => setSelectedId(server.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-muted text-muted-foreground rounded-md p-2">
                        <Server className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold">{server.name}</h3>
                        <p className="text-muted-foreground mt-1 text-sm">{server.url}</p>
                        <p className="text-muted-foreground mt-2 text-xs">
                          {server.tools.length} {server.tools.length === 1 ? "tool" : "tools"}, read
                          on {new Date(server.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${server.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDeleteServer(server)
                      }}
                    >
                      <Trash2 className="text-destructive-text h-4 w-4" />
                    </Button>
                  </div>
                </Card>
              )
            })
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold">
            {selectedServer ? `Tools - ${selectedServer.name}` : "Server Tools"}
          </h2>
          {selectedServer ? (
            <MCPToolsList tools={selectedServer.tools} />
          ) : (
            <Card className="p-12 text-center">
              <p className="text-muted-foreground">Select a server to view its tools</p>
            </Card>
          )}
        </div>
      </div>

      <AddMCPServerDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onAdded={() => mutateServers()}
      />
    </PageFrame>
  )
}
