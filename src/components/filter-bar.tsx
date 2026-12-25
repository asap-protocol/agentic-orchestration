"use client"

import { type ReactNode, useEffect, useRef } from "react"
import { useSearchParams } from "next/navigation"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export interface ListFilter {
  /** The name of the filter in the URL. */
  param: string
  label: string
  /** The first option shows all items. */
  options: { value: string; label: string }[]
}

/** Reads the search and the filter from the URL, so a link opens the same view. */
export function useListFilter({ param, options }: ListFilter) {
  const searchParams = useSearchParams()
  const requested = searchParams.get(param)
  const search = searchParams.get("q") ?? ""
  const all = options[0].value
  const selected = options.find(({ value }) => value === requested)?.value ?? all
  const words = search.trim().toLowerCase()
  return {
    search,
    selected,
    matches: (value: string | null | undefined, texts: string[]) =>
      (selected === all || value === selected) &&
      texts.some((text) => text.toLowerCase().includes(words)),
  }
}

export function setUrlParam(name: string, value: string) {
  const params = new URLSearchParams(window.location.search)
  if (value) params.set(name, value)
  else params.delete(name)
  const query = params.toString()
  // Next.js updates useSearchParams after replaceState, without a request to the server.
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname)
}

interface FilterBarProps {
  filter: ListFilter
  placeholder: string
  /** One item, for example "tool". */
  noun: string
  /** Leave it out while the list loads. */
  count?: number
  /** How many of them are on the page, when it is not all of them. */
  shown?: number
  /** A second `FilterSelect`. */
  children?: ReactNode
}

export function FilterSelect({ filter }: { filter: ListFilter }) {
  const { selected } = useListFilter(filter)
  return (
    <Select
      value={selected}
      onValueChange={(value) =>
        setUrlParam(filter.param, value === filter.options[0].value ? "" : value)
      }
    >
      <SelectTrigger
        className="w-44 max-sm:w-auto max-sm:min-w-32 max-sm:flex-1"
        aria-label={filter.label}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {filter.options.map(({ value, label }) => (
          <SelectItem key={value} value={value}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function FilterBar({ filter, placeholder, noun, count, shown, children }: FilterBarProps) {
  const { search } = useListFilter(filter)
  const inputRef = useRef<HTMLInputElement>(null)

  // The URL changes a moment after each key, so it must not control the input while the user types.
  useEffect(() => {
    const input = inputRef.current
    if (input && input !== document.activeElement) input.value = search
  }, [search])

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="relative w-full sm:w-80">
        <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <Input
          ref={inputRef}
          type="search"
          placeholder={placeholder}
          aria-label={placeholder.replace("...", "")}
          defaultValue={search}
          onChange={(e) => setUrlParam("q", e.target.value)}
          className="pl-9"
        />
      </div>
      <FilterSelect filter={filter} />
      {children}
      <p role="status" className="text-muted-foreground ml-auto text-sm tabular-nums">
        {count !== undefined &&
          `Showing ${shown === undefined ? "" : `${shown} of `}${count} ${count === 1 ? noun : `${noun}s`}`}
      </p>
    </div>
  )
}
