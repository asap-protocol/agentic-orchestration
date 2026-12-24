"use client"

import useSWR from "swr"
import { ArrowRight, LayoutTemplate, Loader2 } from "lucide-react"
import { FilterBar, type ListFilter, useListFilter } from "@/components/filter-bar"
import { PageFrame } from "@/components/page-frame"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/ui/empty-state"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import type { WorkflowTemplate } from "@/lib/workflow-templates"
import { ErrorState } from "@/components/ui/error-state"
import { fetchJson } from "@/lib/fetch-json"
import { useCreateWorkflow } from "@/lib/hooks/use-create-workflow"
import { SIMULATED_STEPS } from "@/lib/workflow-types"
import { TemplatePicture } from "./template-picture"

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
  const { matches } = useListFilter(CATEGORY_FILTER)
  const {
    data: templates,
    error,
    mutate,
  } = useSWR<WorkflowTemplate[], Error>("/api/templates", fetchJson)
  const { creatingFrom, createWorkflow } = useCreateWorkflow()

  const filteredTemplates = templates?.filter(({ category, name, description, tags }) =>
    matches(category, [name, description, ...tags]),
  )

  return (
    <PageFrame title="Templates" description="Copy a workflow, then change it for your needs">
      <FilterBar
        filter={CATEGORY_FILTER}
        placeholder="Search templates..."
        noun="template"
        count={filteredTemplates?.length}
      />

      {filteredTemplates?.length === 0 ? (
        <EmptyState
          icon={LayoutTemplate}
          title="No templates found"
          description="Try adjusting your search or filters."
        />
      ) : filteredTemplates ? (
        <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTemplates.map((template) => (
            <li key={template.id}>
              <TemplateCard
                template={template}
                isCreating={creatingFrom === template.id}
                isDisabled={creatingFrom !== null}
                onUse={() =>
                  createWorkflow(
                    template.id,
                    { name: `${template.name} (Copy)` },
                    `/api/templates/${template.id}`,
                  )
                }
              />
            </li>
          ))}
        </ul>
      ) : error ? (
        <ErrorState title="Could not load the templates" error={error} onRetry={() => mutate()} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-[340px] w-full rounded-lg" />
          ))}
        </div>
      )}
    </PageFrame>
  )
}

interface TemplateCardProps {
  template: WorkflowTemplate
  isCreating: boolean
  isDisabled: boolean
  onUse: () => void
}

function TemplateCard({ template, isCreating, isDisabled, onUse }: TemplateCardProps) {
  const { name, description, tags, nodes } = template
  const simulatedCount = nodes.filter(({ type }) => SIMULATED_STEPS[type]).length
  return (
    <Card className="h-full gap-4 p-4">
      <TemplatePicture template={template} />
      <div className="space-y-1">
        <h2 className="font-semibold">{name}</h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {tags.slice(0, 3).map((tag) => (
          <Badge key={tag} variant="secondary">
            {tag}
          </Badge>
        ))}
      </div>
      {simulatedCount > 0 && (
        <p className="text-warning text-sm">
          {simulatedCount} of {nodes.length} steps {simulatedCount === 1 ? "is" : "are"} simulated
        </p>
      )}
      <Button className="mt-auto w-full" variant="outline" onClick={onUse} disabled={isDisabled}>
        {isCreating ? "Creating..." : "Use template"}
        {isCreating ? <Loader2 className="animate-spin" /> : <ArrowRight />}
      </Button>
    </Card>
  )
}
