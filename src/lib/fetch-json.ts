export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

async function fetchOk(url: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(url, init).catch(() => {
    throw new Error("Could not reach the server. Check your connection and try again.")
  })
  if (res.ok) return res
  const body = await res.json().catch(() => null)
  throw new RequestError(body?.error ?? `The server answered ${res.status} to ${url}`, res.status)
}

/**
 * Fetches JSON, also as the SWR fetcher. When the request fails, throws a RequestError with
 * the reason from the server (`{ error }`), so the screen can show it.
 */
export async function fetchJson<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetchOk(url, init)
  return (await res.json().catch(() => null)) as T
}

/** Gives each JSON line of an answer when it arrives. A connection that breaks ends the lines. */
export async function* fetchJsonLines<T>(url: string, init: RequestInit): AsyncGenerator<T> {
  const headers = { ...init.headers, Accept: "application/x-ndjson" }
  const res = await fetchOk(url, { ...init, headers })
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader()
  let unfinishedLine = ""
  while (true) {
    const { done, value } = await reader.read().catch(() => ({ done: true, value: "" }))
    if (done) return
    const lines = (unfinishedLine + value).split("\n")
    unfinishedLine = lines.pop()!
    for (const line of lines) yield JSON.parse(line) as T
  }
}

export const jsonBody = (method: "POST" | "PATCH" | "PUT", body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})
