"use client"

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MODELS, toGatewayModel } from "@/lib/models"

interface ModelSelectProps {
  id: string
  /** As saved: an old id shows the model that replaces it. */
  value: string | undefined
  onChange: (model: string) => void
}

export function ModelSelect({ id, value, onChange }: ModelSelectProps) {
  const current = toGatewayModel(value)
  const isListed = MODELS.some((model) => model.id === current)
  return (
    <Select value={current} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {!isListed && <SelectItem value={current}>{current}</SelectItem>}
        {MODELS.map((model) => (
          <SelectItem key={model.id} value={model.id}>
            {model.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
