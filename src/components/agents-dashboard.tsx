"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import useSWR from "swr"
import { Plus, Bot, MoreHorizontal, Pencil, Trash2, History } from "lucide-react"
import { setUrlParam } from "@/components/filter-bar"
import { PageFrame } from "@/components/page-frame"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { BentoGrid, BentoCard } from "@/components/ui/bento-grid"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { ErrorState } from "@/components/ui/error-state"
import { fetchJson } from "@/lib/fetch-json"
import { modelName } from "@/lib/models"
import type { Agent } from "@/lib/types"
import { toast } from "sonner"
import { CreateAgentDialog } from "@/components/create-agent-dialog"
import { EditAgentDialog } from "@/components/edit-agent-dialog"
import { formatDistanceToNow } from "date-fns"

export function AgentsDashboard() {
  const {
    data: agents = [],
    error,
    isLoading: loading,
    mutate,
  } = useSWR<Agent[]>("/api/agents", fetchJson)
  const [createDialogOpen, setCreateDialogOpen] = useState(false)
  const [deletingAgentId, setDeletingAgentId] = useState<string | null>(null)
  // The address says which agent is open, so the command menu can link to it.
  const openAgentId = useSearchParams().get("agent")
  const editingAgent = agents.find(({ id }) => id === openAgentId)

  const handleDelete = async (id: string) => {
    try {
      await fetchJson(`/api/agents/${id}`, { method: "DELETE" })
    } catch (err) {
      toast.error("Could not delete the agent", { description: (err as Error).message })
    }
    mutate()
    setDeletingAgentId(null)
  }

  return (
    <PageFrame
      title="Agents"
      description="Create and manage your AI agents"
      actions={
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus />
          New Agent
        </Button>
      }
    >
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[200px] w-full rounded-lg" />
          ))}
        </div>
      ) : error && agents.length === 0 ? (
        <ErrorState title="Could not load your agents" error={error} onRetry={() => mutate()} />
      ) : agents.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="No agents yet"
          description="Create your first AI agent to get started"
          actionLabel="Create Agent"
          onAction={() => setCreateDialogOpen(true)}
        />
      ) : (
        <>
          <BentoGrid>
            <BentoCard
              icon={Bot}
              title="Total Agents"
              value={agents.length}
              description="Configured agents in your workspace"
              className="md:col-span-2"
            />
            <BentoCard
              icon={History}
              title="Latest Activity"
              value={
                agents.length > 0
                  ? formatDistanceToNow(
                      new Date(Math.max(...agents.map((a) => new Date(a.updatedAt).getTime()))),
                      { addSuffix: true },
                    )
                  : "—"
              }
              description="Most recent agent update"
            />
          </BentoGrid>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <Card key={agent.id} className="group">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-muted text-muted-foreground flex h-10 w-10 items-center justify-center rounded-md">
                        <Bot className="h-5 w-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{agent.name}</CardTitle>
                        <p className="text-muted-foreground mt-0.5 text-xs">
                          {modelName(agent.model)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label="Agent actions">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setUrlParam("agent", agent.id)}>
                            <Pencil className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeletingAgentId(agent.id)}
                          >
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="mb-4 line-clamp-2">
                    {agent.description}
                  </CardDescription>
                  <div className="mb-4 flex flex-wrap gap-1.5">
                    {agent.tools.slice(0, 3).map((toolId) => (
                      <Badge key={toolId} variant="secondary">
                        {toolId.replace("-", " ")}
                      </Badge>
                    ))}
                    {agent.tools.length > 3 && (
                      <Badge variant="secondary">+{agent.tools.length - 3} more</Badge>
                    )}
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-muted-foreground text-xs">
                      Updated {formatDistanceToNow(new Date(agent.updatedAt), { addSuffix: true })}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}

      <CreateAgentDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreated={() => mutate()}
      />

      {editingAgent && (
        <EditAgentDialog
          key={editingAgent.id}
          agent={editingAgent}
          open
          onOpenChange={(open) => !open && setUrlParam("agent", "")}
          onUpdated={() => mutate()}
        />
      )}

      <AlertDialog
        open={!!deletingAgentId}
        onOpenChange={(open) => !open && setDeletingAgentId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your agent and remove its
              data from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deletingAgentId && handleDelete(deletingAgentId)}
            >
              Delete Agent
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PageFrame>
  )
}
