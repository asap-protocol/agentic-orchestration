"use client"

import useSWR from "swr"
import { Checkbox } from "@/components/ui/checkbox"
import { FieldError } from "@/components/ui/field"
import { StatusBadge } from "@/components/ui/status-badge"
import { fetchJson } from "@/lib/fetch-json"
import type { Tool } from "@/lib/types"

interface ToolsFieldProps {
  /** Tool ids. */
  value: string[]
  onChange: (value: string[]) => void
}

/** The tools of an agent. */
export function ToolsField({ value, onChange }: ToolsFieldProps) {
  const { data: tools = [], error } = useSWR<Tool[]>("/api/tools", fetchJson)

  return (
    <div className="@container space-y-3" role="group" aria-label="Tools">
      <p className="text-sm leading-none font-medium">Tools</p>
      {error && <FieldError>Could not load the tools: {error.message}</FieldError>}
      <div className="grid gap-3 @md:grid-cols-2">
        {tools.map(({ id, name, description, simulated }) => (
          <label
            key={id}
            className="hover:bg-accent has-data-[state=checked]:border-primary-text flex cursor-pointer items-start space-x-3 rounded-md border p-3 transition-colors"
          >
            <Checkbox
              checked={value.includes(id)}
              onCheckedChange={(checked) =>
                onChange(checked ? [...value, id] : value.filter((toolId) => toolId !== id))
              }
            />
            <span className="space-y-1">
              <span className="flex flex-wrap items-center gap-2 text-sm leading-none font-medium">
                {name}
                {simulated && <StatusBadge status="simulated" />}
              </span>
              <span className="text-muted-foreground block text-xs">{description}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  )
}
