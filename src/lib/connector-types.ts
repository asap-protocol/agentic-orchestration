export type AuthType = "api_key" | "oauth2" | "basic" | "mcp"
export type ConnectorCategory =
  | "storage"
  | "ai"
  | "productivity"
  | "communication"
  | "database"
  | "mcp"

export interface Connector {
  id: string
  name: string
  description: string
  category: ConnectorCategory
  authType: AuthType
  /** The name of an SVG file in `public/connectors`. */
  logo: string
  website?: string
}

export type ConnectorWithStatus = Connector & { connected: boolean }
