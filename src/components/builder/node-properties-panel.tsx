"use client"

import { X } from "lucide-react"
import { ModelSelect } from "@/components/model-select"
import { Button } from "@/components/ui/button"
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
import type { WorkflowNode } from "@/lib/workflow-types"
import { NodeIcon } from "./node-icon"
import { NODE_TYPES } from "./node-types"

interface NodePropertiesPanelProps {
  /** The selected node. Without one, the panel is closed. */
  node: WorkflowNode | undefined
  onClose: () => void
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
  node,
  onClose,
  onChange,
  onCommit,
}: NodePropertiesPanelProps) {
  if (!node) return null
  const formData = node.data

  return (
    <div className="bg-card animate-in slide-in-from-right duration-slow absolute inset-y-0 right-0 z-40 flex w-80 flex-col border-l ease-out">
      <div className="flex items-center gap-3 border-b p-4">
        <NodeIcon type={node.type} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate leading-snug font-semibold">{node.data.label}</h2>
          <p className="text-muted-foreground mt-0.5 text-xs">{NODE_TYPES[node.type].label} Node</p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Close properties">
          <X />
        </Button>
      </div>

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
    </div>
  )
}
