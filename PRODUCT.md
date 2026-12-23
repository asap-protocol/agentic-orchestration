# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

The primary user is a developer in the ASAP Protocol ecosystem. ASAP Protocol is an open standard that lets agents find and call each other. This developer already knows what an agent, a tool and a prompt are.

The developer comes with a task that needs more than one agent. The job is to connect the steps, run them and see what each step did, without code for the orchestration.

## Product Purpose

Agent Builder is a visual editor for agent workflows. A user puts steps on a canvas, connects them, runs the workflow and reads the log of the run.

The product succeeds when a user gets from an idea to a run that they trust, and can say which step caused a bad result.

## Positioning

A workflow is not limited to the agents of its author. Agent Builder reads the open registry of ASAP Protocol, where other people publish their agents. Other builders connect only the agents and integrations that they own.

Open work: the app shows the registry, but a workflow cannot call a registry agent yet.

## Operating Context

- Work happens on a computer, in long sessions, with the canvas as the main area.
- Users sign in with GitHub. Many arrive from the ASAP Protocol site, which uses the same account.
- A run costs money, because it calls models through the Vercel AI Gateway.

## Capabilities and Constraints

- Pages: agents, workflow builder, templates, connectors, MCP servers, ASAP registry, runs, tools and settings. MCP (Model Context Protocol) is a standard that gives tools to an agent.
- Some steps are simulated: a run goes through them, but they do no real work. The list is `SIMULATED_STEPS` in `src/lib/workflow-types.ts`. The interface must mark each of them.
- Supabase stores the data. Without Supabase, the data stays in memory and disappears when the server stops.
- One user, one workspace. Two people cannot edit a workflow at the same time.

## Brand Commitments

- The name is Agent Builder. The domain still says `open-agentic-flow`.
- The interface is in English.
- ASAP Protocol keeps its own name and logo. The app links to it and does not imitate it.

## Evidence on Hand

- `src/lib/workflow-templates.ts` has five real templates.
- The registry has real agents. The app reads them from the ASAP Protocol repository.
- There are no customer names, testimonials or usage numbers. Do not invent them. The `usageCount` values in the templates are sample data.

## Product Principles

1. Tell the truth. Each action shows its real result, and a simulated step never looks like real work.
2. The workflow is the subject. Everything around the canvas helps the user read or change it.
3. Say what failed and what to do next. An error names the cause and gives a way to continue.
4. Do not lose work. A change is saved, or the user knows that it is not.
5. Agents from other people are normal. An agent from the registry gets the same place and the same care as an agent of the user.

## Accessibility & Inclusion

- Text has a contrast of 4.5:1 or more in both themes. Icons and lines that carry meaning have 3:1 or more.
- Color is never the only signal. A status has an icon and a word.
- Open work: full use with the keyboard, less motion for users who ask for it, and larger touch areas.
