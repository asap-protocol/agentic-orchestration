import { getSupabaseServerClient } from "@/lib/supabase/server"
import type { AgentInput } from "@/lib/agent-schema"
import { DEFAULT_MODEL } from "@/lib/models"
import type { Agent } from "@/lib/types"
import { createMemoryRows } from "./memory-rows"

/** Postgres error for a value that is not a UUID. An id like that matches no row. */
export const INVALID_UUID = "22P02"

/** Supabase row shape (snake_case) */
interface AgentRow {
  id: string
  name: string
  description: string | null
  model: string
  system_prompt: string
  tools: string[] | null
  created_at: string
  updated_at: string
}

function mapAgentRow(row: AgentRow): Agent {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    model: row.model,
    systemPrompt: row.system_prompt,
    tools: row.tools ?? [],
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

function toRowValues(agent: Partial<AgentInput>) {
  const { systemPrompt, ...rest } = agent
  return systemPrompt === undefined ? rest : { ...rest, system_prompt: systemPrompt }
}

const sampleAgents = (): Agent[] => [
  {
    id: "research-agent",
    name: "Research Assistant",
    description: "An agent that helps with web research and data gathering",
    model: DEFAULT_MODEL,
    systemPrompt:
      "You are a helpful research assistant. Use the available tools to find and analyze information for the user.",
    tools: ["web-search", "file-search"],
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
  },
  {
    id: "code-agent",
    name: "Code Helper",
    description: "An agent for coding assistance and code execution",
    model: DEFAULT_MODEL,
    systemPrompt: "You are a coding assistant. Help users write, debug, and execute code.",
    tools: ["code-interpreter", "calculate"],
    createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
  },
]

const agentRows = createMemoryRows<Agent>("agents", sampleAgents)

export async function getAgents(workspaceId: string): Promise<Agent[]> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) return agentRows(workspaceId)

  const { data, error } = await supabase
    .from("agents")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })

  if (error) throw new Error(`Failed to list agents of workspace ${workspaceId}: ${error.message}`)
  return (data as AgentRow[]).map(mapAgentRow)
}

export async function getAgent(workspaceId: string, id: string): Promise<Agent | null> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) return agentRows(workspaceId).find((agent) => agent.id === id) ?? null

  const { data, error } = await supabase
    .from("agents")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("id", id)
    .maybeSingle()

  if (error && error.code !== INVALID_UUID) {
    throw new Error(`Failed to load agent ${id}: ${error.message}`)
  }
  return data ? mapAgentRow(data as AgentRow) : null
}

export async function createAgent(workspaceId: string, input: AgentInput): Promise<Agent> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    const now = new Date()
    const agent = { ...input, id: crypto.randomUUID(), createdAt: now, updatedAt: now }
    agentRows(workspaceId).unshift(agent)
    return agent
  }

  const { data, error } = await supabase
    .from("agents")
    .insert({ workspace_id: workspaceId, ...toRowValues(input) })
    .select()
    .single()

  if (error) throw new Error(`Failed to create agent "${input.name}": ${error.message}`)
  return mapAgentRow(data as AgentRow)
}

export async function updateAgent(
  workspaceId: string,
  id: string,
  updates: Partial<AgentInput>,
): Promise<Agent | null> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    const agent = agentRows(workspaceId).find((row) => row.id === id)
    return agent ? Object.assign(agent, updates, { updatedAt: new Date() }) : null
  }

  const { data, error } = await supabase
    .from("agents")
    .update(toRowValues(updates))
    .eq("workspace_id", workspaceId)
    .eq("id", id)
    .select()
    .maybeSingle()

  if (error && error.code !== INVALID_UUID) {
    throw new Error(`Failed to update agent ${id}: ${error.message}`)
  }
  return data ? mapAgentRow(data as AgentRow) : null
}

export async function deleteAgent(workspaceId: string, id: string): Promise<boolean> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    const rows = agentRows(workspaceId)
    const index = rows.findIndex((agent) => agent.id === id)
    if (index >= 0) rows.splice(index, 1)
    return index >= 0
  }

  const { data, error } = await supabase
    .from("agents")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("id", id)
    .select("id")

  if (error && error.code !== INVALID_UUID) {
    throw new Error(`Failed to delete agent ${id}: ${error.message}`)
  }
  return (data?.length ?? 0) > 0
}
