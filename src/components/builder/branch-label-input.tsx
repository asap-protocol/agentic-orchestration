"use client"

import type { ComponentProps } from "react"
import { Input } from "@/components/ui/input"

interface BranchLabelInputProps extends ComponentProps<typeof Input> {
  label: string | undefined
  onSave: (label: string) => void
}

/** Saves when the user leaves the field or presses Enter. */
export function BranchLabelInput({ label = "", onSave, onBlur, ...props }: BranchLabelInputProps) {
  return (
    <Input
      key={label}
      defaultValue={label}
      placeholder="A word, or else"
      maxLength={80}
      onBlur={(event) => {
        const typed = event.target.value.trim()
        if (typed !== label) onSave(typed)
        onBlur?.(event)
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") event.currentTarget.value = label
        if (event.key === "Enter" || event.key === "Escape") event.currentTarget.blur()
      }}
      {...props}
    />
  )
}
