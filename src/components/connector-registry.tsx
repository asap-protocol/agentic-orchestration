"use client"

import { useState, useEffect, useMemo } from "react"
import useSWR from "swr"
import type { ConnectorCategory, ConnectorWithStatus } from "@/lib/connector-types"
import { PageFrame } from "@/components/page-frame"
import { Input } from "@/components/ui/input"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Search, Plug, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { EmptyState } from "@/components/ui/empty-state"
import { ErrorState } from "@/components/ui/error-state"
import { ConnectorCard } from "./connector-card"
import { AddConnectionDialog } from "./add-connection-dialog"
import { fetchJson } from "@/lib/fetch-json"
import { useSearchParams } from "next/navigation"

const categories: { value: ConnectorCategory | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "ai", label: "AI" },
  { value: "storage", label: "Storage" },
  { value: "productivity", label: "Productivity" },
  { value: "communication", label: "Communication" },
  { value: "database", label: "Database" },
  { value: "mcp", label: "MCP" },
  { value: "analytics", label: "Analytics" },
]

export function ConnectorRegistry() {
  const {
    data: connectors = [],
    error,
    isLoading: loading,
    mutate,
  } = useSWR<ConnectorWithStatus[]>("/api/connectors", fetchJson)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedConnector, setSelectedConnector] = useState<ConnectorWithStatus | null>(null)
  const [disconnecting, setDisconnecting] = useState<ConnectorWithStatus | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const searchParams = useSearchParams()

  useEffect(() => {
    const oauthError = searchParams?.get("error")
    if (oauthError) toast.error("Connection failed", { id: "oauth-error", description: oauthError })
  }, [searchParams])

  const filteredConnectors = useMemo(() => {
    let filtered = connectors

    if (selectedCategory !== "all") {
      filtered = filtered.filter((c) => c.category === selectedCategory)
    }

    if (searchQuery) {
      filtered = filtered.filter(
        (c) =>
          c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.description.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    }

    return filtered
  }, [connectors, searchQuery, selectedCategory])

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
            <div className="bg-muted text-muted-foreground rounded-lg p-3">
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
            <div className="bg-muted text-muted-foreground rounded-lg p-3">
              <Plug className="h-6 w-6" />
            </div>
            <div>
              <p className="text-muted-foreground text-sm">Available</p>
              <p className="text-2xl font-bold">{totalCount}</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
          <Input
            placeholder="Search connectors..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList className="w-full justify-start">
          {categories.map((cat) => (
            <TabsTrigger key={cat.value} value={cat.value}>
              {cat.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={selectedCategory} className="mt-6">
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[220px] w-full rounded-xl" />
              ))}
            </div>
          ) : error && connectors.length === 0 ? (
            <ErrorState
              title="Could not load the connectors"
              error={error}
              onRetry={() => mutate()}
            />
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
        </TabsContent>
      </Tabs>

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
