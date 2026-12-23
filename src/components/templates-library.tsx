"use client"

import {
  type LucideIcon,
  Sparkles,
  Users,
  BarChart3,
  FileText,
  Zap,
  ArrowRight,
  LayoutTemplate,
} from "lucide-react"
import { FilterBar, type ListFilter, useListFilter } from "@/components/filter-bar"
import { PageFrame } from "@/components/page-frame"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import type { WorkflowTemplate } from "@/lib/workflow-templates"
import useSWR, { mutate as mutateKey } from "swr"
import { toast } from "sonner"
import { ErrorState } from "@/components/ui/error-state"
import { fetchJson, jsonBody } from "@/lib/fetch-json"
import type { Workflow } from "@/lib/workflow-types"
import { useRouter } from "next/navigation"

const CATEGORY_ICONS: Record<WorkflowTemplate["category"], LucideIcon> = {
  "customer-support": Users,
  "data-analysis": BarChart3,
  "content-creation": FileText,
  automation: Zap,
  research: Sparkles,
}

const CATEGORY_FILTER: ListFilter = {
  param: "category",
  label: "Filter by category",
  options: [
    { value: "all", label: "All categories" },
    { value: "customer-support", label: "Customer Support" },
    { value: "data-analysis", label: "Data Analysis" },
    { value: "content-creation", label: "Content Creation" },
    { value: "automation", label: "Automation" },
    { value: "research", label: "Research" },
  ],
}

export function TemplatesLibrary() {
  const router = useRouter()
  const { search, selected, matches } = useListFilter(CATEGORY_FILTER)

  const {
    data: allTemplates,
    error,
    mutate,
  } = useSWR<WorkflowTemplate[]>("/api/templates", fetchJson)
  const { data: popularTemplates } = useSWR<WorkflowTemplate[]>(
    "/api/templates?popular=true",
    fetchJson,
  )

  const filteredTemplates = allTemplates?.filter(({ category, name, description, tags }) =>
    matches(category, [name, description, ...tags]),
  )
  const isFiltered = search !== "" || selected !== "all"

  const handleUseTemplate = async ({ id, name }: WorkflowTemplate) => {
    try {
      const workflow = await fetchJson<Workflow>(
        `/api/templates/${id}`,
        jsonBody("POST", { name: `${name} (Copy)` }),
      )
      await mutateKey("/api/workflows")
      router.push(`/builder?workflow=${workflow.id}`)
    } catch (error) {
      toast.error(`Could not copy ${name}`, { description: (error as Error).message })
    }
  }

  return (
    <PageFrame
      title="Workflow Templates"
      description="Start with pre-built workflows and customize them for your needs"
    >
      <FilterBar
        filter={CATEGORY_FILTER}
        placeholder="Search templates..."
        noun="template"
        count={filteredTemplates?.length}
      />

      {!isFiltered && popularTemplates && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Popular Templates</h2>
          <TemplateGrid templates={popularTemplates} onUse={handleUseTemplate} />
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">{isFiltered ? "Search Results" : "All Templates"}</h2>
        {filteredTemplates?.length === 0 ? (
          <EmptyState
            icon={LayoutTemplate}
            title="No templates found"
            description="Try adjusting your search or filters."
          />
        ) : filteredTemplates ? (
          <TemplateGrid templates={filteredTemplates} onUse={handleUseTemplate} />
        ) : error ? (
          <ErrorState title="Could not load the templates" error={error} onRetry={() => mutate()} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-[220px] w-full rounded-lg" />
            ))}
          </div>
        )}
      </section>
    </PageFrame>
  )
}

interface TemplateGridProps {
  templates: WorkflowTemplate[]
  onUse: (template: WorkflowTemplate) => void
}

function TemplateGrid({ templates, onUse }: TemplateGridProps) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {templates.map((template) => {
        const Icon = CATEGORY_ICONS[template.category]
        return (
          <Card key={template.id} className="gap-0 p-6">
            <div className="mb-4 flex items-start justify-between">
              <div className="bg-muted text-muted-foreground rounded-md p-2.5">
                <Icon className="h-5 w-5" />
              </div>
              <span className="text-muted-foreground text-xs">{template.usageCount} uses</span>
            </div>
            <h3 className="mb-2 font-semibold">{template.name}</h3>
            <p className="text-muted-foreground mb-4 line-clamp-2 text-sm">
              {template.description}
            </p>
            <div className="mb-4 flex flex-wrap gap-1.5">
              {template.tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>
            <Button className="mt-auto w-full" variant="outline" onClick={() => onUse(template)}>
              Use Template
              <ArrowRight />
            </Button>
          </Card>
        )
      })}
    </div>
  )
}
