import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { fetchRegistryAgents, getRegistryCategories } from "@/lib/registry"
import { RegistryContent } from "@/components/registry/registry-content"
import { PageFrame } from "@/components/page-frame"
import { EmptyState } from "@/components/ui/empty-state"
import { AlertCircle, Globe } from "lucide-react"

export default async function MarketplacePage() {
  const session = await auth()
  if (!session) redirect("/login")

  const { agents, error } = await fetchRegistryAgents()
  const categories = getRegistryCategories(agents)

  return (
    <PageFrame
      title="ASAP Agent Registry"
      description="Discover agents registered on the ASAP Protocol network"
    >
      {error ? (
        <EmptyState
          icon={AlertCircle}
          title="Failed to load registry"
          description={error}
          actionLabel="Try again"
          actionHref="/marketplace"
        />
      ) : agents.length === 0 ? (
        <EmptyState
          icon={Globe}
          title="No agents registered yet"
          description="No agents are currently registered on the ASAP Protocol network."
        />
      ) : (
        <RegistryContent agents={agents} categories={categories} />
      )}
    </PageFrame>
  )
}
