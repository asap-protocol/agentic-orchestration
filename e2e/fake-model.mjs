// The test server loads this file (playwright.config.ts). It answers in place of the AI gateway,
// so a run in a test works without a key and always gives the same answer.
const realFetch = globalThis.fetch

const answerTo = (message) => {
  if (/invoice|billing/i.test(message)) return "billing"
  if (/crash|technical/i.test(message)) return "technical"
  return `Answer to: ${message}`
}

globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input)
  if (!url.startsWith("https://ai-gateway.vercel.sh/")) return realFetch(input, init)

  const { prompt } = JSON.parse(init.body)
  const message = prompt.findLast(({ role }) => role !== "system").content[0].text
  // Time to see the running state.
  await new Promise((resolve) => setTimeout(resolve, 400))
  if (/no model/i.test(message)) {
    const error = { message: "The model is not available", type: "invalid_request_error" }
    return Response.json({ error }, { status: 400 })
  }
  return Response.json({
    content: [{ type: "text", text: answerTo(message) }],
    finishReason: { unified: "stop", raw: "stop" },
    usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } },
    warnings: [],
  })
}
