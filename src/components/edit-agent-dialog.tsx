"use client"

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ModelSelect } from "@/components/model-select"
import { ToolsField } from "@/components/tools-field"
import { fetchJson, jsonBody } from "@/lib/fetch-json"
import { toGatewayModel } from "@/lib/models"
import type { Agent } from "@/lib/types"
import { toast } from "sonner"

interface EditAgentDialogProps {
  agent: Agent
  open: boolean
  onOpenChange: (open: boolean) => void
  onUpdated: () => void
}

export function EditAgentDialog({ agent, open, onOpenChange, onUpdated }: EditAgentDialogProps) {
  const [name, setName] = useState(agent.name)
  const [description, setDescription] = useState(agent.description)
  const [model, setModel] = useState(agent.model)
  const [systemPrompt, setSystemPrompt] = useState(agent.systemPrompt)
  const [selectedTools, setSelectedTools] = useState<string[]>(agent.tools)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setName(agent.name)
    setDescription(agent.description)
    setModel(agent.model)
    setSystemPrompt(agent.systemPrompt)
    setSelectedTools(agent.tools)
  }, [agent])

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("Please enter an agent name")
      return
    }

    setLoading(true)
    try {
      await fetchJson(
        `/api/agents/${agent.id}`,
        jsonBody("PATCH", {
          name,
          description,
          model: toGatewayModel(model),
          systemPrompt,
          tools: selectedTools,
        }),
      )

      toast.success("Agent updated successfully")
      onOpenChange(false)
      onUpdated()
    } catch (err) {
      toast.error("Could not save the agent", { description: (err as Error).message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Agent</DialogTitle>
          <DialogDescription>Update your agent&apos;s configuration</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="edit-name">Name</Label>
            <Input
              id="edit-name"
              placeholder="My Agent"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">Description</Label>
            <Input
              id="edit-description"
              placeholder="A helpful assistant for..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-model">Model</Label>
            <ModelSelect id="edit-model" value={model} onChange={setModel} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-systemPrompt">System Prompt</Label>
            <Textarea
              id="edit-systemPrompt"
              placeholder="You are a helpful AI assistant..."
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={4}
            />
          </div>

          <ToolsField value={selectedTools} onChange={setSelectedTools} />
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
