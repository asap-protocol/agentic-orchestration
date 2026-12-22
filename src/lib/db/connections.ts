import { encryptSecret } from "@/lib/secret-box"
import { getSupabaseServerClient } from "@/lib/supabase/server"
import { createMemoryRows } from "./memory-rows"

const connectedIds = createMemoryRows<string>("connections")

/** Ids only: the `config` column holds the encrypted API key and must not reach a route. */
export async function getConnectedConnectorIds(workspaceId: string): Promise<string[]> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) return connectedIds(workspaceId)

  const { data, error } = await supabase
    .from("connections")
    .select("connector_id")
    .eq("workspace_id", workspaceId)

  if (error) {
    throw new Error(`Failed to list connections of workspace ${workspaceId}: ${error.message}`)
  }
  return data.map((row) => row.connector_id as string)
}

export async function createConnection(
  workspaceId: string,
  { connectorId, name, apiKey }: { connectorId: string; name: string; apiKey: string },
): Promise<void> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    connectedIds(workspaceId).push(connectorId)
    return
  }

  const { error } = await supabase.from("connections").insert({
    workspace_id: workspaceId,
    connector_id: connectorId,
    name,
    config: { apiKey: encryptSecret(apiKey) },
    status: "connected",
  })
  if (error) throw new Error(`Failed to save the ${connectorId} connection: ${error.message}`)
}

/** Deletes every key that the workspace saved for this connector. */
export async function deleteConnections(workspaceId: string, connectorId: string): Promise<void> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    const ids = connectedIds(workspaceId)
    ids.splice(0, ids.length, ...ids.filter((id) => id !== connectorId))
    return
  }

  const { error } = await supabase
    .from("connections")
    .delete()
    .eq("workspace_id", workspaceId)
    .eq("connector_id", connectorId)
  if (error) throw new Error(`Failed to disconnect ${connectorId}: ${error.message}`)
}
