/** Ids of the AI Gateway, `<provider>/<model>`. List: https://ai-gateway.vercel.sh/v1/models */
export const MODELS = [
  { id: "openai/gpt-4o", name: "GPT-4o" },
  { id: "openai/gpt-4o-mini", name: "GPT-4o mini" },
  { id: "anthropic/claude-opus-5.6", name: "Claude Opus 5.6" },
  { id: "anthropic/claude-sonnet-5.6", name: "Claude Sonnet 5.6" },
  { id: "anthropic/claude-haiku-5.5", name: "Claude Haiku 5.5" },
]

export const DEFAULT_MODEL = "openai/gpt-4o"

/** Ids that saved agents and workflows have. The gateway no longer has the last three models. */
const OLD_MODEL_IDS: Record<string, string> = {
  "gpt-4o": "openai/gpt-4o",
  "gpt-4o-mini": "openai/gpt-4o-mini",
  "gpt-4-turbo": "openai/gpt-4o",
  "claude-sonnet-4-20250514": "anthropic/claude-sonnet-5.6",
  "claude-3-5-haiku-20241022": "anthropic/claude-haiku-5.5",
}

/**
 * The id to send to the gateway for a saved model.
 *
 * @example
 * toGatewayModel("gpt-4o") // "openai/gpt-4o"
 */
export function toGatewayModel(savedModel: string | undefined): string {
  if (!savedModel) return DEFAULT_MODEL
  return OLD_MODEL_IDS[savedModel] ?? savedModel
}

export function modelName(savedModel: string | undefined): string {
  const id = toGatewayModel(savedModel)
  return MODELS.find((model) => model.id === id)?.name ?? id
}
