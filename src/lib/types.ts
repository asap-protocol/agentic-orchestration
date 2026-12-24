export interface Agent {
  id: string
  name: string
  description: string
  model: string
  systemPrompt: string
  tools: string[]
  createdAt: Date
  updatedAt: Date
}

export interface Tool {
  id: string
  name: string
  description: string
  inputSchema: Record<string, unknown>
  category: "web" | "data" | "code" | "utility"
  /** Gives invented answers. */
  simulated?: boolean
}
