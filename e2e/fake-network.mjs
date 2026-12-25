// The test server loads this file (playwright.config.ts). It answers in place of the AI gateway and
// of the agent registry on GitHub, so a test needs no key and no network, and always gets the same.
const realFetch = globalThis.fetch

const REGISTRY = "https://raw.githubusercontent.com/asap-protocol/asap-protocol/main/"
const registryFiles = {
  "registry.json": {
    agents: [
      {
        id: "urn:asap:agent:test:writer",
        name: "Test Writer",
        description: "Writes short answers for the tests.",
        version: "1.0.0",
        category: "Writing",
        tags: ["writing", "answers"],
        skills: ["write"],
        capabilities: { skills: [{ id: "summarize", description: "Makes a text shorter" }] },
        endpoints: {
          http: "https://example.com/asap",
          manifest: "https://example.com/.well-known/asap/manifest.json",
        },
        auth: { schemes: ["bearer"] },
        sla: { max_response_time_seconds: 5 },
        repository_url: "https://example.com/repository",
        documentation_url: "https://example.com/documentation",
        built_with: "LangChain",
      },
    ],
  },
  "revoked_agents.json": { revoked: [] },
}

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
  if (url.startsWith(REGISTRY)) return Response.json(registryFiles[url.slice(REGISTRY.length)])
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
