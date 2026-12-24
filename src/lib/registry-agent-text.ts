import type { RegistryAgent } from "@/types/registry"

const words = (id: string) => id.toLowerCase().replace(/[-_]/g, " ")

export const agentSkills = ({ skills, capabilities }: RegistryAgent): string[] => [
  ...new Set([...(skills ?? []), ...(capabilities?.skills ?? []).map(({ id }) => id)].map(words)),
]

/** The tags that say more than the category and the skills. Most of them only repeat one. */
export function otherTags(agent: RegistryAgent): string[] {
  const known = [...agentSkills(agent), words(agent.category ?? "")]
  return (agent.tags ?? []).filter((tag) => !known.includes(words(tag)))
}

/** The version of the agent, or else the version of the protocol that it speaks. */
export function agentVersion({ version, asap_version }: RegistryAgent): string | undefined {
  if (version) return `v${version}`
  return asap_version && `ASAP ${asap_version}`
}
