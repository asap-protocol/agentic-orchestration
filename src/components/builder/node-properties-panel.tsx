"use client"

import { ChevronLeft, ChevronRight, Settings2 } from "lucide-react"
import { ModelSelect } from "@/components/model-select"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { WorkflowNode } from "@/lib/workflow-types"
import { NodeIcon } from "./node-icon"
import { NODE_TYPES } from "./node-types"

interface NodePropertiesPanelProps {
  isOpen: boolean
  onToggle: () => void
  node: WorkflowNode | undefined
  onChange: (data: WorkflowNode["data"]) => void
  /** The user finished with a field. */
  onCommit: () => void
}

const GUARDRAIL_TYPES = [
  { value: "jailbreak", label: "Jailbreak Detection" },
  { value: "pii", label: "PII Masking" },
  { value: "custom", label: "Custom Rules" },
]

export function NodePropertiesPanel({
  isOpen,
  onToggle,
  node,
  onChange,
  onCommit,
}: NodePropertiesPanelProps) {
  const formData = node?.data ?? { label: "" }

  return (
    <div
      className={cn(
        "bg-card duration-slow relative z-40 border-l transition-[width]",
        isOpen ? "w-80" : "w-0",
      )}
    >
      {/* Toggle Button */}
      <Button
        variant="outline"
        size="icon"
        className="bg-card text-muted-foreground absolute top-4 -left-4 z-50 h-8 w-8 rounded-full"
        onClick={onToggle}
        aria-label={isOpen ? "Close properties panel" : "Open properties panel"}
      >
        {isOpen ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </Button>

      {isOpen && (
        <div className="flex h-full flex-col">
          {node ? (
            <>
              {/* Header */}
              <div className="border-b py-4 pr-4 pl-6">
                <div className="flex items-center gap-3">
                  <NodeIcon type={node.type} />
                  <div>
                    <h2 className="leading-snug font-semibold">{node.data.label}</h2>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {NODE_TYPES[node.type].label} Node
                    </p>
                  </div>
                </div>
              </div>

              {/* Properties Form */}
              <div className="flex-1 space-y-4 overflow-y-auto p-4" onBlur={onCommit}>
                {/* Label (all nodes) */}
                <div className="space-y-2">
                  <Label htmlFor="label">Label</Label>
                  <Input
                    id="label"
                    value={formData.label}
                    onChange={(e) => onChange({ ...formData, label: e.target.value })}
                  />
                </div>

                {/* Description (all nodes) */}
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description || ""}
                    onChange={(e) => onChange({ ...formData, description: e.target.value })}
                    rows={2}
                    className="resize-none"
                  />
                </div>

                {/* Agent-specific fields */}
                {node.type === "agent" && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="model">Model</Label>
                      <ModelSelect
                        id="model"
                        value={formData.model}
                        onChange={(model) => {
                          onChange({ ...formData, model })
                          onCommit()
                        }}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="systemPrompt">System Prompt</Label>
                      <Textarea
                        id="systemPrompt"
                        value={formData.systemPrompt || ""}
                        onChange={(e) => onChange({ ...formData, systemPrompt: e.target.value })}
                        rows={4}
                        placeholder="You are a helpful assistant..."
                        className="resize-none"
                      />
                    </div>
                  </>
                )}

                {/* Guardrail-specific fields */}
                {node.type === "guardrail" && (
                  <div className="space-y-2">
                    <Label htmlFor="guardrailType">Guardrail Type</Label>
                    <Select
                      value={formData.guardrailType || "jailbreak"}
                      onValueChange={(value) => {
                        onChange({
                          ...formData,
                          guardrailType: value as "jailbreak" | "pii" | "custom",
                        })
                        onCommit()
                      }}
                    >
                      <SelectTrigger id="guardrailType" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GUARDRAIL_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Condition-specific fields */}
                {node.type === "condition" && (
                  <div className="space-y-2">
                    <Label htmlFor="condition">Condition Expression</Label>
                    <Textarea
                      id="condition"
                      value={formData.condition || ""}
                      onChange={(e) => onChange({ ...formData, condition: e.target.value })}
                      rows={3}
                      placeholder="e.g., intent === 'support'"
                      className="resize-none font-mono"
                    />
                  </div>
                )}

                {/* MCP-specific fields */}
                {node.type === "mcp" && (
                  <div className="space-y-2">
                    <Label htmlFor="mcpServer">MCP Server URL</Label>
                    <Input
                      id="mcpServer"
                      value={formData.mcpServer || ""}
                      onChange={(e) => onChange({ ...formData, mcpServer: e.target.value })}
                      placeholder="https://mcp.example.com"
                    />
                  </div>
                )}
              </div>
            </>
          ) : (
            <EmptyState
              icon={Settings2}
              title="No Node Selected"
              description="Click a node on the canvas to configure its properties here."
            />
          )}
        </div>
      )}
    </div>
  )
}
