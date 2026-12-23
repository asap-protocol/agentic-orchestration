"use client"

import { useState } from "react"
import { Globe } from "lucide-react"
import type { RegistryAgent } from "@/types/registry"
import { FilterBar, type ListFilter, useListFilter } from "@/components/filter-bar"
import { EmptyState } from "@/components/ui/empty-state"
import { RegistryAgentCard } from "./registry-agent-card"
import { RegistryAgentDetail } from "./registry-agent-detail"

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

  const filteredAgents = agents.filter((agent) =>
    matches(agent.category, [agent.name, agent.description, agent.id, ...(agent.tags ?? [])]),
  )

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
      />

      {filteredAgents.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAgents.map((agent) => (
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

      <RegistryAgentDetail agent={selectedAgent} open={detailOpen} onOpenChange={setDetailOpen} />
    </div>
  )
}
