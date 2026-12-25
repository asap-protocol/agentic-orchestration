"use client"

import useSWR from "swr"
import { type LucideIcon, Wrench, Globe, Database, Code, Sparkles } from "lucide-react"
import { FilterBar, type ListFilter, useListFilter } from "@/components/filter-bar"
import { PageFrame } from "@/components/page-frame"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { StatusBadge } from "@/components/ui/status-badge"
import { Badge } from "@/components/ui/badge"
import { ErrorState } from "@/components/ui/error-state"
import { fetchJson } from "@/lib/fetch-json"
import type { Tool } from "@/lib/types"

const CATEGORY_ICONS: Record<Tool["category"], LucideIcon> = {
  web: Globe,
  data: Database,
  code: Code,
  utility: Sparkles,
}

const CATEGORY_FILTER: ListFilter = {
  param: "category",
  label: "Filter by category",
  options: [
    { value: "all", label: "All categories" },
    { value: "web", label: "Web" },
    { value: "data", label: "Data" },
    { value: "code", label: "Code" },
    { value: "utility", label: "Utility" },
  ],
}

export function ToolsLibrary() {
  const { data: tools, error, mutate } = useSWR<Tool[]>("/api/tools", fetchJson)
  const { matches } = useListFilter(CATEGORY_FILTER)

  const filteredTools = tools?.filter((tool) =>
    matches(tool.category, [tool.name, tool.description]),
  )

  return (
    <PageFrame
      title="Tools"
      description="What an agent can do besides write. A simulated tool gives invented answers"
    >
      <FilterBar
        filter={CATEGORY_FILTER}
        placeholder="Search tools..."
        noun="tool"
        count={filteredTools?.length}
      />

      {filteredTools?.length === 0 ? (
        <EmptyState
          icon={Wrench}
          title="No tools found"
          description="Try adjusting your search or filters."
        />
      ) : filteredTools ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => {
            const Icon = CATEGORY_ICONS[tool.category]
            return (
              <Card key={tool.id} className="min-w-0">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="bg-muted text-muted-foreground flex h-10 w-10 items-center justify-center rounded-md">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex gap-1.5">
                      {tool.simulated && <StatusBadge status="simulated" />}
                      <Badge variant="outline" className="capitalize">
                        {tool.category}
                      </Badge>
                    </div>
                  </div>
                  <CardTitle className="mt-3">{tool.name}</CardTitle>
                  <CardDescription>{tool.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-muted-foreground text-xs font-medium">Input Schema</p>
                    <pre
                      className="bg-muted overflow-auto rounded-md p-2 text-xs"
                      // It scrolls, so the arrow keys must reach it.
                      tabIndex={0}
                      role="group"
                      aria-label={`Input schema of ${tool.name}`}
                    >
                      {JSON.stringify(tool.inputSchema, null, 2)}
                    </pre>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      ) : error ? (
        <ErrorState title="Could not load the tools" error={error} onRetry={() => mutate()} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[180px] w-full rounded-lg" />
          ))}
        </div>
      )}
    </PageFrame>
  )
}
