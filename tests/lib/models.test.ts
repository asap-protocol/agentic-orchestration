import { describe, expect, it } from "vitest"
import { DEFAULT_MODEL, MODELS, modelName, toGatewayModel } from "@/lib/models"

const ids = MODELS.map((model) => model.id)

describe("models", () => {
  it.each([
    "gpt-4o",
    "gpt-4o-mini",
    "gpt-4-turbo",
    "claude-sonnet-4-20250514",
    "claude-3-5-haiku-20241022",
    undefined,
  ])("gives the saved model %s an id that the gateway has", (saved) => {
    expect(ids).toContain(toGatewayModel(saved))
  })

  it("keeps the ids of the gateway, also when they are not in the list", () => {
    expect(ids).toContain(DEFAULT_MODEL)
    expect(toGatewayModel("google/gemini-3-flash")).toBe("google/gemini-3-flash")
    expect(modelName("google/gemini-3-flash")).toBe("google/gemini-3-flash")
    expect(modelName("gpt-4o")).toBe("GPT-4o")
  })
})
