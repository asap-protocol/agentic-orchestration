import { toast } from "sonner"
import { useSyncExternalStore } from "react"

let lastRequest: Promise<unknown> = Promise.resolve()
let waitingCount = 0
const listeners = new Set<() => void>()

function changeWaitingCount(change: 1 | -1) {
  waitingCount += change
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** True while a request of `safeFetch` waits for its answer. */
export const useIsSaving = () =>
  useSyncExternalStore(
    subscribe,
    () => waitingCount > 0,
    () => false,
  )

/** Resolves when every request that is waiting now has its answer. */
export const requestsSettled = () => lastRequest

/**
 * Fetch for builder actions. When it fails, shows a toast with the action and the reason, and
 * gives back a response with `ok: false`. It never rejects.
 *
 * Requests go out one at a time. The routes read the workflow, change it and write it back, so
 * two at the same moment would lose one of the changes.
 *
 * @example
 * const res = await safeFetch("Could not add the node", `/api/workflows/${id}/nodes`, init)
 * if (res.ok) mutateWorkflow(id)
 */
export async function safeFetch(
  failure: string,
  url: string,
  init?: RequestInit,
): Promise<Response> {
  const request = lastRequest.then(() => fetch(url, init))
  lastRequest = request.catch(() => {})
  changeWaitingCount(1)

  let res: Response
  try {
    res = await request
  } catch {
    toast.error(failure, { description: "Could not reach the server. Check your connection." })
    return new Response(null, { status: 503 })
  } finally {
    changeWaitingCount(-1)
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
