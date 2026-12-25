"use client"

import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Globe } from "lucide-react"
import type { RegistryAgent } from "@/types/registry"
import { FilterBar, type ListFilter, useListFilter } from "@/components/filter-bar"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { RegistryAgentCard } from "./registry-agent-card"
import { RegistryAgentDetail } from "./registry-agent-detail"

const PAGE_SIZE = 24

interface RegistryContentProps {
  agents: RegistryAgent[]
  categories: string[]
}

export function RegistryContent({ agents, categories }: RegistryContentProps) {
  const categoryFilter: ListFilter = {
    param: "category",
    label: "Filter by category",
    options: [
      { value: "all", label: "All categories" },
      ...categories.map((category) => ({
        value: category,
        label: category.charAt(0).toUpperCase() + category.slice(1),
      })),
    ],
  }
  const { matches } = useListFilter(categoryFilter)
  const [selectedAgent, setSelectedAgent] = useState<RegistryAgent | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const gridRef = useRef<HTMLDivElement>(null)

  const filteredAgents = agents.filter((agent) =>
    matches(agent.category, [agent.name, agent.description, agent.id, ...(agent.tags ?? [])]),
  )

  const hasMore = filteredAgents.length > limit

  function showMore() {
    flushSync(() => setLimit(limit + PAGE_SIZE))
    // The button moves down or goes away, so the focus goes to the first new agent.
    gridRef.current?.children[limit]?.querySelector("button")?.focus()
  }

  function handleViewDetails(agent: RegistryAgent) {
    setSelectedAgent(agent)
    setDetailOpen(true)
  }

  return (
    <div className="space-y-6">
      <FilterBar
        filter={categoryFilter}
        placeholder="Search agents..."
        noun="agent"
        count={filteredAgents.length}
        shown={hasMore ? limit : undefined}
      />

      {filteredAgents.length > 0 ? (
        <div ref={gridRef} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAgents.slice(0, limit).map((agent) => (
            <RegistryAgentCard key={agent.id} agent={agent} onViewDetails={handleViewDetails} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Globe}
          title="No agents found"
          description="Try adjusting your search or filters."
        />
      )}
      {hasMore && (
        <Button variant="outline" className="mx-auto flex" onClick={showMore}>
          Show more
        </Button>
      )}

      <RegistryAgentDetail agent={selectedAgent} open={detailOpen} onOpenChange={setDetailOpen} />
    </div>
  )
}
