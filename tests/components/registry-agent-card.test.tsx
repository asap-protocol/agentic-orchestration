// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { RegistryAgentCard } from "@/components/registry/registry-agent-card"
import type { RegistryAgent } from "@/types/registry"

const fullAgent: RegistryAgent = {
  id: "urn:asap:agent:user:test-agent",
  name: "Test Agent",
  version: "1.2.3",
  description: "A test agent for unit testing purposes",
  category: "automation",
  skills: ["code_review", "summarize"],
  tags: ["Automation", "code-review", "summarize", "enterprise"],
  auth: { schemes: ["bearer"] },
  capabilities: { skills: [{ id: "summarize", description: "Makes a text shorter" }] },
  endpoints: { asap: "https://example.com/asap" },
  sla: { max_response_time_seconds: 5 },
  repository_url: "https://github.com/test/repo",
  documentation_url: null,
  built_with: "langchain",
}

const minimalAgent: RegistryAgent = {
  id: "urn:asap:agent:user:minimal",
  name: "Minimal Agent",
  version: "0.1.0",
  description: "Agent with only required fields",
}

describe("RegistryAgentCard", () => {
  it("renders agent name and version badge", () => {
    render(<RegistryAgentCard agent={fullAgent} onViewDetails={vi.fn()} />)
    expect(screen.getByText("Test Agent")).toBeInTheDocument()
    expect(screen.getByText("v1.2.3")).toBeInTheDocument()
  })

  it("renders description", () => {
    render(<RegistryAgentCard agent={fullAgent} onViewDetails={vi.fn()} />)
    expect(screen.getByText("A test agent for unit testing purposes")).toBeInTheDocument()
  })

  it("renders category badge when category is not null", () => {
    render(<RegistryAgentCard agent={fullAgent} onViewDetails={vi.fn()} />)
    expect(screen.getByText("automation")).toBeInTheDocument()
  })

  it("does NOT render category badge when category is undefined", () => {
    render(<RegistryAgentCard agent={minimalAgent} onViewDetails={vi.fn()} />)
    expect(screen.queryByText("automation")).not.toBeInTheDocument()
  })

  it("calls onViewDetails when View Details button is clicked", () => {
    const onViewDetails = vi.fn()
    render(<RegistryAgentCard agent={fullAgent} onViewDetails={onViewDetails} />)
    fireEvent.click(screen.getByRole("button", { name: /view details/i }))
    expect(onViewDetails).toHaveBeenCalledWith(fullAgent)
  })

  it("says what the agent does, what it needs and how fast it answers", () => {
    render(<RegistryAgentCard agent={fullAgent} onViewDetails={vi.fn()} />)
    expect(screen.getAllByRole("definition").map((answer) => answer.textContent)).toEqual([
      "code review, summarize",
      "bearer",
      "less than 5s",
    ])
  })

  it("does not invent an answer that the registry does not have", () => {
    render(<RegistryAgentCard agent={minimalAgent} onViewDetails={vi.fn()} />)
    expect(screen.queryAllByRole("definition")).toEqual([])
  })

  it("leaves out the tags that repeat the category or a skill", () => {
    render(<RegistryAgentCard agent={fullAgent} onViewDetails={vi.fn()} />)
    expect(screen.getByText("enterprise")).toBeInTheDocument()
    expect(screen.queryByText("Automation")).not.toBeInTheDocument()
    expect(screen.queryByText("code-review")).not.toBeInTheDocument()
  })

  it("does not show the version of the protocol as the version of the agent", () => {
    const agent = { ...minimalAgent, version: undefined, asap_version: "2.0.0" }
    render(<RegistryAgentCard agent={agent} onViewDetails={vi.fn()} />)
    expect(screen.getByText("ASAP 2.0.0")).toBeInTheDocument()
  })
})
