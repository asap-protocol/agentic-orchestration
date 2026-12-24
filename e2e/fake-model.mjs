// The test server loads this file (playwright.config.ts). It answers in place of the AI gateway,
// so a run in a test works without a key and always gives the same answer.
const realFetch = globalThis.fetch

const textOf = ({ content }) => (typeof content === "string" ? content : content[0].text)

function answerTo(prompt) {
  const system = prompt
    .filter(({ role }) => role === "system")
    .map(textOf)
    .join()
  const message = textOf(prompt.findLast(({ role }) => role === "user"))
  if (!system.includes("classifier")) return `Answer to: ${message}`
  return /invoice/i.test(message) ? "billing" : /crash/i.test(message) ? "technical" : "general"
}

globalThis.fetch = async (input, init) => {
  const url = String(input?.url ?? input)
  if (!url.startsWith("https://ai-gateway.vercel.sh/")) return realFetch(input, init)

  const { prompt } = JSON.parse(init.body)
  // Time to see the running state.
  await new Promise((resolve) => setTimeout(resolve, 400))
  if (/no model/i.test(JSON.stringify(prompt))) {
    const error = { message: "The model is not available", type: "invalid_request_error" }
    return Response.json({ error }, { status: 400 })
  }
  return Response.json({
    content: [{ type: "text", text: answerTo(prompt) }],
    finishReason: { unified: "stop", raw: "stop" },
    usage: { inputTokens: { total: 1 }, outputTokens: { total: 1 } },
    warnings: [],
  })
}
