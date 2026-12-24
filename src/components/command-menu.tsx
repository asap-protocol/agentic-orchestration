"use client"

import { useRouter } from "next/navigation"
import useSWR from "swr"
import { Bot, Workflow as WorkflowIcon } from "lucide-react"
import { NAV_PAGES } from "@/components/nav-pages"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import { fetchJson } from "@/lib/fetch-json"
import type { Agent } from "@/lib/types"
import type { Workflow } from "@/lib/workflow-types"

/** The pages, workflows and agents that a command menu can open. */
export function GoToCommands({ onGo }: { onGo: () => void }) {
  const router = useRouter()
  const workflows = useSWR<Workflow[], Error>("/api/workflows", fetchJson)
  const agents = useSWR<Agent[], Error>("/api/agents", fetchJson)
  const error = workflows.error ?? agents.error

  const goTo = (href: string) => () => {
    onGo()
    router.push(href)
  }

  return (
    <>
      <CommandGroup heading="Pages">
        {NAV_PAGES.map(({ href, name, icon: Icon }) => (
          <CommandItem key={href} onSelect={goTo(href)}>
            <Icon />
            {name}
          </CommandItem>
        ))}
      </CommandGroup>
      {!!workflows.data?.length && (
        <CommandGroup heading="Workflows">
          {workflows.data.map(({ id, name }) => (
            <CommandItem
              key={id}
              value={id}
              keywords={[name]}
              onSelect={goTo(`/builder?workflow=${id}`)}
            >
              <WorkflowIcon />
              <span className="truncate">{name}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {!!agents.data?.length && (
        <CommandGroup heading="Agents">
          {agents.data.map(({ id, name }) => (
            <CommandItem
              key={id}
              value={id}
              keywords={[name]}
              onSelect={goTo(`/agents?agent=${id}`)}
            >
              <Bot />
              <span className="truncate">{name}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {error && (
        <p className="text-destructive-text px-4 py-2 text-sm">
          Could not load your workflows and agents: {error.message}
        </p>
      )}
    </>
  )
}

interface CommandMenuProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandMenu({ open, onOpenChange }: CommandMenuProps) {
  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Command menu"
      description="Open a page, a workflow or an agent"
    >
      <CommandInput placeholder="Go to a page, a workflow or an agent" />
      <CommandList>
        <CommandEmpty>Nothing has this name</CommandEmpty>
        <GoToCommands onGo={() => onOpenChange(false)} />
      </CommandList>
    </CommandDialog>
  )
}
