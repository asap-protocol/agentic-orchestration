export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

/**
 * Fetches JSON, also as the SWR fetcher. When the request fails, throws a RequestError with
 * the reason from the server (`{ error }`), so the screen can show it.
 */
export async function fetchJson<T = unknown>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init).catch(() => {
    throw new Error("Could not reach the server. Check your connection and try again.")
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    throw new RequestError(body?.error ?? `The server answered ${res.status} to ${url}`, res.status)
  }
  return body as T
}

export const jsonBody = (method: "POST" | "PATCH" | "PUT", body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
})
