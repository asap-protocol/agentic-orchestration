export type AuthType = "api_key" | "oauth2" | "basic" | "mcp"
export type ConnectorCategory =
  | "storage"
  | "ai"
  | "productivity"
  | "communication"
  | "analytics"
  | "database"
  | "mcp"

export interface Connector {
  id: string
  name: string
  description: string
  category: ConnectorCategory
  authType: AuthType
  icon: string
  color: string
  website?: string
  docsUrl?: string
  isOfficial?: boolean
  isPremium?: boolean
}

export type ConnectorWithStatus = Connector & { connected: boolean }
