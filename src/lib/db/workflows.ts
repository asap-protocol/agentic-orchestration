import { getSupabaseServerClient } from "@/lib/supabase/server"
import type { Workflow, WorkflowNode, Connection } from "@/lib/workflow-types"
import { INVALID_UUID } from "./agents"
import { createMemoryRows } from "./memory-rows"
import { mapWorkflowRow, mapWorkflowRows, type WorkflowRow } from "./workflow-mapper"

/** Without Supabase there is only one workspace. */
const memoryRows = createMemoryRows<Workflow>("workflows")
const localWorkflows = () => memoryRows("local")

export async function getWorkflows(workspaceId: string): Promise<Workflow[]> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    return [...localWorkflows()].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
  }
  const { data, error } = await supabase
    .from("workflows")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false })

  if (error) throw error
  return mapWorkflowRows((data ?? []) as WorkflowRow[])
}

export async function getWorkflow(id: string, workspaceId?: string): Promise<Workflow | null> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) return localWorkflows().find((workflow) => workflow.id === id) ?? null
  let query = supabase.from("workflows").select("*").eq("id", id)
  if (workspaceId) query = query.eq("workspace_id", workspaceId)
  const { data, error } = await query.maybeSingle()

  if (error && error.code !== INVALID_UUID) {
    throw new Error(`Failed to load workflow ${id}: ${error.message}`)
  }
  return data ? mapWorkflowRow(data as WorkflowRow) : null
}

export async function createWorkflow(
  workspaceId: string,
  workflow: Omit<Workflow, "id" | "version" | "createdAt" | "updatedAt">,
): Promise<Workflow> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    const now = new Date()
    const created = {
      ...workflow,
      id: crypto.randomUUID(),
      version: 1,
      createdAt: now,
      updatedAt: now,
    }
    localWorkflows().push(created)
    return created
  }

  const { data, error } = await supabase
    .from("workflows")
    .insert({
      workspace_id: workspaceId,
      name: workflow.name,
      description: workflow.description,
      nodes: workflow.nodes,
      connections: workflow.connections,
    })
    .select()
    .single()

  if (error) throw error
  return mapWorkflowRow(data as WorkflowRow)
}

export async function updateWorkflow(
  id: string,
  updates: Partial<Workflow>,
  workspaceId?: string,
): Promise<Workflow> {
  const supabase = await getSupabaseServerClient()

  const payload: Record<string, unknown> = {}
  if (updates.name !== undefined) payload.name = updates.name
  if (updates.description !== undefined) payload.description = updates.description
  if (updates.nodes !== undefined) payload.nodes = updates.nodes
  if (updates.connections !== undefined) payload.connections = updates.connections

  if (!supabase) {
    const workflow = localWorkflows().find((row) => row.id === id)
    if (!workflow) throw new Error(`Workflow ${id} not found`)
    return Object.assign(workflow, payload, { updatedAt: new Date() })
  }

  let query = supabase.from("workflows").update(payload).eq("id", id)
  if (workspaceId) {
    query = query.eq("workspace_id", workspaceId)
  }

  const { data, error } = await query.select().single()

  if (error) throw error
  return mapWorkflowRow(data as WorkflowRow)
}

export async function deleteWorkflow(id: string, workspaceId?: string): Promise<boolean> {
  const supabase = await getSupabaseServerClient()
  if (!supabase) {
    const index = localWorkflows().findIndex((workflow) => workflow.id === id)
    if (index >= 0) localWorkflows().splice(index, 1)
    return index >= 0
  }

  let query = supabase.from("workflows").delete().eq("id", id)
  if (workspaceId) {
    query = query.eq("workspace_id", workspaceId)
  }

  const { error } = await query

  return !error
}

export async function addWorkflowNode(
  workflowId: string,
  node: Omit<WorkflowNode, "id">,
  workspaceId?: string,
): Promise<Workflow> {
  const workflow = await getWorkflow(workflowId, workspaceId)
  if (!workflow) throw new Error("Workflow not found")

  const newNode: WorkflowNode = { ...node, id: crypto.randomUUID() }
  const updatedNodes = [...workflow.nodes, newNode]

  return await updateWorkflow(workflowId, { nodes: updatedNodes }, workspaceId)
}

export async function updateWorkflowNode(
  workflowId: string,
  nodeId: string,
  updates: Partial<WorkflowNode>,
  workspaceId?: string,
): Promise<Workflow> {
  const workflow = await getWorkflow(workflowId, workspaceId)
  if (!workflow) throw new Error("Workflow not found")

  const updatedNodes = workflow.nodes.map((node) => {
    if (node.id !== nodeId) return node
    const merged = { ...node, ...updates }
    if (updates.parentId === null) delete merged.parentId
    return merged
  })

  return await updateWorkflow(workflowId, { nodes: updatedNodes }, workspaceId)
}

/** Resolves to null when the workflow does not exist. */
export async function moveWorkflowNodes(
  workflowId: string,
  places: Pick<WorkflowNode, "id" | "position">[],
  workspaceId: string,
): Promise<Workflow | null> {
  const workflow = await getWorkflow(workflowId, workspaceId)
  if (!workflow) return null

  const positions = new Map(places.map(({ id, position }) => [id, position]))
  const nodes = workflow.nodes.map((node) => ({
    ...node,
    position: positions.get(node.id) ?? node.position,
  }))
  return updateWorkflow(workflowId, { nodes }, workspaceId)
}

/** Also deletes the connections of the nodes. Resolves to null when the workflow does not exist. */
export async function deleteWorkflowItems(
  workflowId: string,
  { nodeIds, connectionIds }: { nodeIds: string[]; connectionIds: string[] },
  workspaceId: string,
): Promise<Workflow | null> {
  const workflow = await getWorkflow(workflowId, workspaceId)
  if (!workflow) return null

  const nodes = workflow.nodes.filter(({ id }) => !nodeIds.includes(id))
  const connections = workflow.connections.filter(
    ({ id, sourceId, targetId }) =>
      !connectionIds.includes(id) && !nodeIds.includes(sourceId) && !nodeIds.includes(targetId),
  )
  return updateWorkflow(workflowId, { nodes, connections }, workspaceId)
}

export async function addWorkflowConnection(
  workflowId: string,
  connection: Omit<Connection, "id">,
  workspaceId?: string,
): Promise<Workflow> {
  const workflow = await getWorkflow(workflowId, workspaceId)
  if (!workflow) throw new Error("Workflow not found")

  const exists = workflow.connections.some(
    (c) => c.sourceId === connection.sourceId && c.targetId === connection.targetId,
  )
  if (exists) throw new Error("Connection already exists")

  const newConnection: Connection = { ...connection, id: crypto.randomUUID() }
  const updatedConnections = [...workflow.connections, newConnection]

  return await updateWorkflow(workflowId, { connections: updatedConnections }, workspaceId)
}

export async function labelWorkflowConnection(
  workflowId: string,
  connectionId: string,
  label: string,
  workspaceId: string,
): Promise<Connection> {
  const workflow = await getWorkflow(workflowId, workspaceId)
  const connection = workflow?.connections.find(({ id }) => id === connectionId)
  if (!workflow || !connection) {
    throw new Error(`Connection ${connectionId} does not exist in workflow ${workflowId}`)
  }

  const labelled = { ...connection, label }
  const connections = workflow.connections.map((c) => (c === connection ? labelled : c))
  await updateWorkflow(workflowId, { connections }, workspaceId)
  return labelled
}
