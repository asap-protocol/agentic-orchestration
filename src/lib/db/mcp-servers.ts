import type { MCPServer, MCPTool } from "@/lib/mcp-types"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import { INVALID_UUID } from "./agents"
import { createMemoryRows } from "./memory-rows"

interface MCPServerRow {
  id: string
  name: string
  url: string
  tools: MCPTool[] | null
  created_at: string
}

function mapServerRow(row: MCPServerRow): MCPServer {
  return {
    id: row.id,
    name: row.name,
    url: row.url,
    tools: row.tools ?? [],
    createdAt: new Date(row.created_at),
  }
}

const serverRows = createMemoryRows<MCPServer>("MCP servers")

export async function getMcpServers(workspaceId: string): Promise<MCPServer[]> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) return serverRows(workspaceId)

  const { data, error } = await supabase
    .from("mcp_servers")
    .select("id, name, url, tools, created_at")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })

  if (error) {
    throw new Error(`Failed to list MCP servers of workspace ${workspaceId}: ${error.message}`)
  }
  return (data as MCPServerRow[]).map(mapServerRow)
}

export async function createMcpServer(
  workspaceId: string,
  server: Pick<MCPServer, "name" | "url" | "tools">,
): Promise<MCPServer> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    const row = { ...server, id: crypto.randomUUID(), createdAt: new Date() }
    serverRows(workspaceId).unshift(row)
    return row
  }

  const { data, error } = await supabase
    .from("mcp_servers")
    .insert({ workspace_id: workspaceId, protocol: "http", status: "connected", ...server })
    .select("id, name, url, tools, created_at")
    .single()

  if (error) throw new Error(`Failed to save MCP server "${server.name}": ${error.message}`)
  return mapServerRow(data as MCPServerRow)
}

export async function deleteMcpServer(workspaceId: string, id: string): Promise<boolean> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    const rows = serverRows(workspaceId)
    const index = rows.findIndex((server) => server.id === id)
    if (index >= 0) rows.splice(index, 1)
    return index >= 0
  }

  const { data, error } = await supabase
    .from("mcp_servers")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("id", id)
    .select("id")

  if (error && error.code !== INVALID_UUID) {
    throw new Error(`Failed to delete MCP server ${id}: ${error.message}`)
  }
  return (data?.length ?? 0) > 0
}
