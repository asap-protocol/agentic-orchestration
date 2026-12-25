"use client"

import Link from "next/link"
import type { ConnectorWithStatus } from "@/lib/connector-types"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { StatusBadge } from "@/components/ui/status-badge"
import { ExternalLink, Plug } from "lucide-react"

interface ConnectorCardProps {
  connector: ConnectorWithStatus
  onConnect: (connector: ConnectorWithStatus) => void
  onDisconnect: (connector: ConnectorWithStatus) => void
}

/** How the user gives access to the service. */
function accessText({ authType, name }: ConnectorWithStatus): string {
  switch (authType) {
    case "api_key":
      return "API key"
    case "oauth2":
      return `Sign in with ${name.split(" ")[0]}`
    case "basic":
      return "User name and password"
    case "mcp":
      return "MCP server"
  }
}

export function ConnectorCard({ connector, onConnect, onDisconnect }: ConnectorCardProps) {
  // The logos have one color, so they take the color of the text in both themes.
  const logo = `url(/connectors/${connector.logo}.svg) center / contain no-repeat`
  return (
    <Card className="gap-4 p-6">
      <div className="flex items-start gap-3">
        <div className="bg-muted flex size-12 shrink-0 items-center justify-center rounded-md">
          <span className="bg-foreground size-6" style={{ mask: logo }} />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{connector.name}</h2>
          <p className="text-muted-foreground text-sm">{accessText(connector)}</p>
        </div>
        {connector.connected && <StatusBadge status="connected" />}
      </div>

      <p className="text-muted-foreground text-sm">{connector.description}</p>

      <div className="mt-auto flex items-center gap-2">
        {connector.connected ? (
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onDisconnect(connector)}
          >
            Disconnect
          </Button>
        ) : connector.authType === "api_key" ? (
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onConnect(connector)}
          >
            <Plug />
            Connect
          </Button>
        ) : connector.authType === "mcp" ? (
          <Button variant="outline" size="sm" className="flex-1" asChild>
            <Link href="/mcp">Add as MCP server</Link>
          </Button>
        ) : (
          <Button variant="outline" size="sm" className="flex-1" disabled>
            Not available yet
          </Button>
        )}
        {connector.website && (
          <Button variant="ghost" size="icon" asChild aria-label={`Open ${connector.name} website`}>
            <a href={connector.website} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" />
            </a>
          </Button>
        )}
      </div>
    </Card>
  )
}
