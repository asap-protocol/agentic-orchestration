"use client"

import type { RegistryAgent } from "@/types/registry"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { agentSkills, agentVersion, otherTags } from "@/lib/registry-agent-text"

interface RegistryAgentCardProps {
  agent: RegistryAgent
  onViewDetails: (agent: RegistryAgent) => void
}

export function RegistryAgentCard({ agent, onViewDetails }: RegistryAgentCardProps) {
  const version = agentVersion(agent)
  const responseSeconds = agent.sla?.max_response_time_seconds
  // An agent does not have to give these to the registry.
  const answers = [
    { question: "Does", answer: agentSkills(agent).join(", ") },
    { question: "Needs", answer: agent.auth?.schemes?.join(", ") },
    { question: "Answers in", answer: responseSeconds && `less than ${responseSeconds}s` },
  ].filter(({ answer }) => answer)

  return (
    <Card className="gap-3">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base leading-snug">{agent.name}</CardTitle>
          {version && <span className="text-muted-foreground shrink-0 text-xs">{version}</span>}
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        <p className="text-muted-foreground line-clamp-2 text-sm">{agent.description}</p>
        {answers.length > 0 && (
          <dl className="space-y-1 text-sm">
            {answers.map(({ question, answer }) => (
              <div key={question} className="flex gap-2">
                <dt className="text-muted-foreground shrink-0">{question}</dt>
                <dd>{answer}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="flex flex-wrap gap-1.5">
          {agent.category && <Badge variant="outline">{agent.category}</Badge>}
          {otherTags(agent).map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </CardContent>
      <CardFooter>
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => onViewDetails(agent)}
          aria-label={`View details for ${agent.name}`}
        >
          View details
        </Button>
      </CardFooter>
    </Card>
  )
}
