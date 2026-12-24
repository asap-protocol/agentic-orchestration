"use client"

import { useSearchParams } from "next/navigation"
import { Globe, X } from "lucide-react"
import { setUrlParam } from "@/components/filter-bar"
import { Button } from "@/components/ui/button"

interface AsapAgentBannerProps {
  urn: string
  name?: string
  isMissing?: boolean
}

/** Says which registry agent the user came from: `/builder?asapAgent=<urn>`. */
export function AsapAgentBanner({ urn, name, isMissing }: AsapAgentBannerProps) {
  if (!useSearchParams().has("asapAgent")) return null

  return (
    <div role="status" className="bg-card flex items-center gap-3 border-b px-4 py-2 text-sm">
      <Globe className="text-muted-foreground h-4 w-4 shrink-0" />
      <p className="text-muted-foreground min-w-0 flex-1">
        {name && <span className="text-foreground font-medium">{name} </span>}
        <span className="font-mono text-xs break-all">{urn}</span>{" "}
        {isMissing
          ? "is not in the registry, or it was revoked."
          : "comes from the registry. A workflow cannot use it yet."}
      </p>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setUrlParam("asapAgent", "")}
        aria-label="Close the registry agent message"
      >
        <X />
      </Button>
    </div>
  )
}
