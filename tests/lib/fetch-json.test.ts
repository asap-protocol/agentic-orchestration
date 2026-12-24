import { afterEach, expect, it, vi } from "vitest"
import { fetchJsonLines } from "@/lib/fetch-json"

afterEach(() => vi.unstubAllGlobals())

function answerWith(chunks: Uint8Array[], end: (c: ReadableStreamDefaultController) => void) {
  let next = 0
  const body = new ReadableStream({
    pull: (controller) =>
      next < chunks.length ? controller.enqueue(chunks[next++]) : end(controller),
  })
  vi.stubGlobal("fetch", async () => new Response(body))
}

it.each([
  ["closes", (controller: ReadableStreamDefaultController) => controller.close()],
  ["breaks", (controller: ReadableStreamDefaultController) => controller.error(new Error("x"))],
])("reads lines that arrive in pieces, until the connection %s", async (_, end) => {
  const bytes = new TextEncoder().encode('{"n":"é"}\n{"n":2}\n{"n":')
  // The first cut is inside a letter of two bytes.
  answerWith([bytes.slice(0, 7), bytes.slice(7, 13), bytes.slice(13)], end)

  const values = []
  for await (const value of fetchJsonLines("/x", {})) values.push(value)
  expect(values).toEqual([{ n: "é" }, { n: 2 }])
})
