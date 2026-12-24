"use client"

import { useState, useEffect } from "react"
import useSWR from "swr"
import type { ConnectorWithStatus } from "@/lib/connector-types"
import { FilterBar, type ListFilter, useListFilter } from "@/components/filter-bar"
import { PageFrame } from "@/components/page-frame"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Info, Plug } from "lucide-react"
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

  const filteredConnectors = connectors
    .filter((c) => matches(c.category, [c.name, c.description]))
    .sort((a, b) => Number(b.connected) - Number(a.connected))

  const handleConnect = (connector: ConnectorWithStatus) => {
    setSelectedConnector(connector)
    setDialogOpen(true)
  }

  const handleConnectionAdded = () => {
    setDialogOpen(false)
    mutate()
  }

  const disconnect = async ({ id, name }: ConnectorWithStatus) => {
    try {
      await fetchJson(`/api/connections?connectorId=${id}`, { method: "DELETE" })
      toast.success(`${name} disconnected`)
      mutate()
    } catch (err) {
      toast.error(`Could not disconnect ${name}`, { description: (err as Error).message })
    }
  }

  return (
    <PageFrame title="Connectors" description="Save your access to other services">
      <Alert role="note">
        <Info />
        <AlertTitle>Workflows do not use these connections yet</AlertTitle>
        <AlertDescription>
          You can save an API key now. The app keeps it encrypted until a step can use it.
        </AlertDescription>
      </Alert>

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

      <ConfirmDialog
        title={disconnecting && `Disconnect ${disconnecting.name}?`}
        description="This deletes the saved API key. No workflow uses it. To connect again, you must enter the key again."
        action="Disconnect"
        onConfirm={() => disconnecting && disconnect(disconnecting)}
        onClose={() => setDisconnecting(null)}
      />
    </PageFrame>
  )
}
