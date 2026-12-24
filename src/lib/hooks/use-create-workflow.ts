import { useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { mutate } from "swr"
import { fetchJson, jsonBody } from "@/lib/fetch-json"
import type { Workflow } from "@/lib/workflow-types"

/**
 * Creates a workflow and opens it in the builder. `creatingFrom` is the key of the button that the
 * user pressed. It stays until the builder opens, so the button can show that it works.
 */
export function useCreateWorkflow() {
  const router = useRouter()
  const [creatingFrom, setCreatingFrom] = useState<string | null>(null)

  const createWorkflow = async (key: string, content: object, url = "/api/workflows") => {
    setCreatingFrom(key)
    try {
      const { id } = await fetchJson<Workflow>(url, jsonBody("POST", content))
      void mutate("/api/workflows")
      router.push(`/builder?workflow=${id}`)
    } catch (error) {
      toast.error("Could not create the workflow", { description: (error as Error).message })
      setCreatingFrom(null)
    }
  }

  return { creatingFrom, createWorkflow }
}
