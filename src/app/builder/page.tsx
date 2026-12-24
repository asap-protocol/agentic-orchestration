import type { Metadata } from "next"
import { Suspense } from "react"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { AsapAgentBanner } from "@/components/builder/asap-agent-banner"
import { BuilderClient } from "@/components/builder/builder-client"
import { fetchRegistryAgents } from "@/lib/registry"
import { agentUrnSchema } from "@/lib/registry-schema"

export const metadata: Metadata = { title: "Workflows" }

export default async function BuilderPage({
  searchParams,
}: {
  searchParams: Promise<{ asapAgent?: string | string[] }>
}) {
  const session = await auth()
  if (!session) redirect("/login")

  const { data: urn } = agentUrnSchema.safeParse((await searchParams).asapAgent)

  return (
    <BuilderClient>
      {urn && (
        <Suspense fallback={<AsapAgentBanner urn={urn} />}>
          <NamedAgentBanner urn={urn} />
        </Suspense>
      )}
    </BuilderClient>
  )
}

async function NamedAgentBanner({ urn }: { urn: string }) {
  const { agents, error } = await fetchRegistryAgents()
  const agent = agents.find(({ id }) => id === urn)
  return <AsapAgentBanner urn={urn} name={agent?.name} isMissing={!agent && !error} />
}
