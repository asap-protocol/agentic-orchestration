"use client"

import { useState, useEffect } from "react"
import useSWR from "swr"
import type { ConnectorWithStatus } from "@/lib/connector-types"
import { FilterBar, type ListFilter, useListFilter } from "@/components/filter-bar"
import { PageFrame } from "@/components/page-frame"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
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
import { Plug, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { ConnectorCard } from "./connector-card"
import { AddConnectionDialog } from "./add-connection-dialog"
import { fetchJson } from "@/lib/fetch-json"
import { useSearchParams } from "next/navigation"

const CATEGORY_FILTER: ListFilter = {
  param: "category",
  label: "Filter by category",
  options: [
    { value: "all", label: "All categories" },
    { value: "ai", label: "AI" },
    { value: "storage", label: "Storage" },
    { value: "productivity", label: "Productivity" },
    { value: "communication", label: "Communication" },
    { value: "database", label: "Database" },
    { value: "mcp", label: "MCP" },
    { value: "analytics", label: "Analytics" },
  ],
}

export function ConnectorRegistry() {
  const {
    data: connectors = [],
    error,
    isLoading: loading,
    mutate,
  } = useSWR<ConnectorWithStatus[]>("/api/connectors", fetchJson)
  const { matches } = useListFilter(CATEGORY_FILTER)
  const [selectedConnector, setSelectedConnector] = useState<ConnectorWithStatus | null>(null)
  const [disconnecting, setDisconnecting] = useState<ConnectorWithStatus | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const oauthError = useSearchParams().get("error")

  useEffect(() => {
    if (oauthError) toast.error("Connection failed", { id: "oauth-error", description: oauthError })
  }, [oauthError])

  const filteredConnectors = connectors.filter((c) => matches(c.category, [c.name, c.description]))

  const handleConnect = (connector: ConnectorWithStatus) => {
    setSelectedConnector(connector)
    setDialogOpen(true)
  }

  const handleConnectionAdded = () => {
    setDialogOpen(false)
    mutate()
  }

  const handleDisconnect = async () => {
    if (!disconnecting) return
    try {
      await fetchJson(`/api/connections?connectorId=${disconnecting.id}`, { method: "DELETE" })
      toast.success(`${disconnecting.name} disconnected`)
      mutate()
    } catch (err) {
      toast.error(`Could not disconnect ${disconnecting.name}`, {
        description: (err as Error).message,
      })
    } finally {
      setDisconnecting(null)
    }
  }

  const connectedCount = connectors.filter((c) => c.connected).length
  const totalCount = connectors.length

  return (
    <PageFrame
      title="Connector Registry"
      description="Manage all your data and tool connections in one place"
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="bg-muted text-muted-foreground rounded-md p-3">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Connected</p>
              <p className="text-2xl font-bold">{connectedCount}</p>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="bg-muted text-muted-foreground rounded-md p-3">
              <Plug className="h-6 w-6" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Available</p>
              <p className="text-2xl font-bold">{totalCount}</p>
            </div>
          </div>
        </Card>
      </div>

      <FilterBar
        filter={CATEGORY_FILTER}
        placeholder="Search connectors..."
        noun="connector"
        count={connectors.length > 0 ? filteredConnectors.length : undefined}
      />

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[220px] w-full rounded-lg" />
          ))}
        </div>
      ) : error && connectors.length === 0 ? (
        <ErrorState title="Could not load the connectors" error={error} onRetry={() => mutate()} />
      ) : filteredConnectors.length === 0 ? (
        <EmptyState
          icon={Plug}
          title="No connectors found"
          description="Try adjusting your search or filters."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredConnectors.map((connector) => (
            <ConnectorCard
              key={connector.id}
              connector={connector}
              onConnect={handleConnect}
              onDisconnect={setDisconnecting}
            />
          ))}
        </div>
      )}

      {selectedConnector && (
        <AddConnectionDialog
          key={selectedConnector.id}
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          connector={selectedConnector}
          onSuccess={handleConnectionAdded}
        />
      )}

      <AlertDialog open={disconnecting !== null} onOpenChange={() => setDisconnecting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {disconnecting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This deletes the saved API key. To connect again, you must enter the key again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDisconnect}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageFrame>
  )
}
