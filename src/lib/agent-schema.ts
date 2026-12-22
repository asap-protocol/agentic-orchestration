import { z } from "zod"

export const agentInputSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().max(500).default(""),
  model: z.string().min(1).max(100),
  systemPrompt: z.string().max(20_000),
  tools: z.array(z.string().max(100)).max(50).default([]),
})

export type AgentInput = z.infer<typeof agentInputSchema>

/** `.partial()` alone would fill the defaults, and an update of the name would clear the tools. */
export const agentUpdateSchema = agentInputSchema
  .extend({
    description: agentInputSchema.shape.description.unwrap(),
    tools: agentInputSchema.shape.tools.unwrap(),
  })
  .partial()
