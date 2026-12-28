import { toast } from "sonner"

/**
 * Fetch for builder actions. When it fails, shows a toast with the action and the reason, and
 * gives back a response with `ok: false`. It never rejects.
 *
 * A request that changes the open workflow waits for its turn, see `inTurn`.
 *
 * @example
 * const { ok } = await safeFetch("Could not add the node", `/api/workflows/${id}/nodes`, init)
 */
export async function safeFetch(
  failure: string,
  url: string,
  init?: RequestInit,
): Promise<Response> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch {
    toast.error(failure, { description: "Could not reach the server. Check your connection." })
    return new Response(null, { status: 503 })
  }
  if (!res.ok) {
    const body = await res
      .clone()
      .json()
      .catch(() => null)
    toast.error(failure, { description: body?.error ?? `The server answered ${res.status}` })
  }
  return res
}
