// @vitest-environment jsdom
import { beforeEach, describe, it, expect, vi } from "vitest"
import { act, render, screen, fireEvent } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { RegistryContent } from "@/components/registry/registry-content"
import type { RegistryAgent } from "@/types/registry"

/** The address bar of jsdom, with the `replaceState` patch that Next.js has. */
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react")
  const listeners = new Set<() => void>()
  const replaceState = window.history.replaceState.bind(window.history)
  window.history.replaceState = (...args) => {
    replaceState(...args)
    listeners.forEach((notify) => notify())
  }
  const subscribe = (notify: () => void) => {
    listeners.add(notify)
    return () => listeners.delete(notify)
  }
  return {
    useSearchParams: () =>
      new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search)),
  }
})

const mockAgents: RegistryAgent[] = [
  {
    id: "urn:asap:agent:user:alpha",
    name: "Alpha Bot",
    version: "1.0.0",
    description: "An alpha automation agent",
    category: "automation",
    tags: ["ai"],
  },
  {
    id: "urn:asap:agent:user:beta",
    name: "Beta Analyzer",
    version: "2.0.0",
    description: "A beta analytics agent",
    category: "analytics",
    tags: ["data"],
  },
  {
    id: "urn:asap:agent:user:gamma",
    name: "Gamma Worker",
    version: "0.5.0",
    description: "A gamma automation worker",
    category: "automation",
    tags: ["worker"],
  },
]

const categories = ["analytics", "automation"]

// jsdom does not have it, and the Radix select calls it.
Element.prototype.scrollIntoView = vi.fn()

describe("RegistryContent", () => {
  beforeEach(() => window.history.replaceState(null, "", "/registry"))

  it("renders all agents when no search query", () => {
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    expect(screen.getByText("Alpha Bot")).toBeInTheDocument()
    expect(screen.getByText("Beta Analyzer")).toBeInTheDocument()
    expect(screen.getByText("Gamma Worker")).toBeInTheDocument()
    expect(screen.getByText("Showing 3 agents")).toBeInTheDocument()
  })

  it("filters agents by name (case-insensitive)", () => {
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    const input = screen.getByPlaceholderText(/search agents/i)
    fireEvent.change(input, { target: { value: "alpha" } })
    expect(screen.getByText("Alpha Bot")).toBeInTheDocument()
    expect(screen.queryByText("Beta Analyzer")).not.toBeInTheDocument()
    expect(screen.getByText("Showing 1 agent")).toBeInTheDocument()
  })

  it("filters agents by description", () => {
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    const input = screen.getByPlaceholderText(/search agents/i)
    fireEvent.change(input, { target: { value: "analytics" } })
    expect(screen.getByText("Beta Analyzer")).toBeInTheDocument()
    expect(screen.queryByText("Alpha Bot")).not.toBeInTheDocument()
  })

  it("filters agents by tag (search by 'ai' shows only Alpha Bot)", () => {
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    const input = screen.getByPlaceholderText(/search agents/i)
    fireEvent.change(input, { target: { value: "ai" } })
    expect(screen.getByText("Alpha Bot")).toBeInTheDocument()
    expect(screen.queryByText("Beta Analyzer")).not.toBeInTheDocument()
    expect(screen.queryByText("Gamma Worker")).not.toBeInTheDocument()
    expect(screen.getByText("Showing 1 agent")).toBeInTheDocument()
  })

  it("filters agents by category and keeps it in the URL", async () => {
    const user = userEvent.setup()
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    await user.click(screen.getByRole("combobox", { name: "Filter by category" }))
    await user.click(screen.getByRole("option", { name: "Automation" }))
    expect(screen.getByText("Showing 2 agents")).toBeInTheDocument()
    expect(screen.queryByText("Beta Analyzer")).not.toBeInTheDocument()
    expect(window.location.search).toBe("?category=automation")

    await user.click(screen.getByRole("combobox", { name: "Filter by category" }))
    await user.click(screen.getByRole("option", { name: "All categories" }))
    expect(screen.getByText("Showing 3 agents")).toBeInTheDocument()
    expect(window.location.search).toBe("")
  })

  it("opens with the search and the category of the URL", () => {
    window.history.replaceState(null, "", "/registry?q=worker&category=automation")
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    expect(screen.getByPlaceholderText(/search agents/i)).toHaveValue("worker")
    expect(screen.getByText("Gamma Worker")).toBeInTheDocument()
    expect(screen.getByText("Showing 1 agent")).toBeInTheDocument()
  })

  it("shows all agents for a category that does not exist", () => {
    window.history.replaceState(null, "", "/registry?category=nope")
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    expect(screen.getByText("Showing 3 agents")).toBeInTheDocument()
  })

  it("empties the search field when a link clears the URL", () => {
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    const input = screen.getByPlaceholderText(/search agents/i)
    fireEvent.change(input, { target: { value: "alpha" } })
    act(() => window.history.replaceState(null, "", "/registry"))
    expect(input).toHaveValue("")
  })

  it("shows 24 agents, and more when the user asks for them", async () => {
    const user = userEvent.setup()
    const agents = Array.from({ length: 30 }, (_, i) => ({
      ...mockAgents[0],
      id: `agent-${i}`,
      name: `Agent ${i}`,
    }))
    render(<RegistryContent agents={agents} categories={categories} />)
    const cards = () => screen.getAllByRole("button", { name: /view details/i })
    expect(cards()).toHaveLength(24)
    expect(screen.getByText("Showing 24 of 30 agents")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Show more" }))
    expect(cards()).toHaveLength(30)
    expect(cards()[24]).toHaveFocus()
    expect(screen.getByText("Showing 30 agents")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument()
  })

  it("shows empty state when search yields no results", () => {
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    const input = screen.getByPlaceholderText(/search agents/i)
    fireEvent.change(input, { target: { value: "nonexistent agent xyz" } })
    expect(screen.getByText("No agents found")).toBeInTheDocument()
    expect(screen.getByText("Try adjusting your search or filters.")).toBeInTheDocument()
  })

  it("renders empty state when agents array is empty", () => {
    render(<RegistryContent agents={[]} categories={[]} />)
    expect(screen.getByText("No agents found")).toBeInTheDocument()
    expect(screen.getByText("Showing 0 agents")).toBeInTheDocument()
  })

  it("opens detail dialog when View Details is clicked", () => {
    render(<RegistryContent agents={mockAgents} categories={categories} />)
    fireEvent.click(screen.getAllByRole("button", { name: /view details/i })[0])
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByRole("dialog")).toHaveTextContent("Alpha Bot")
    expect(screen.getByRole("dialog")).toHaveTextContent("An alpha automation agent")
  })
})
