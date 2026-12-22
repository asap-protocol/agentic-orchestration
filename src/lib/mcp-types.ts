export interface MCPTool {
  name: string
  description: string
  inputSchema: Record<string, unknown>
}

export interface MCPServer {
  id: string
  name: string
  url: string
  /** Read from the server when it was added. */
  tools: MCPTool[]
  createdAt: Date
}
