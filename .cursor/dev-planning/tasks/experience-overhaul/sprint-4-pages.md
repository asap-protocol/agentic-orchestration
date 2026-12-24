# Sprint 4: Pages and navigation

> **Status:** Done and in review (2026-12-24): [#65](https://github.com/asap-protocol/agentic-orchestration/pull/65) (navigation), [#66](https://github.com/asap-protocol/agentic-orchestration/pull/66) (runs, Home, agents) and [#67](https://github.com/asap-protocol/agentic-orchestration/pull/67) (the other pages). Each PR starts from the one before it. Two tasks have a smaller scope: see [What this sprint leaves out](#what-this-sprint-leaves-out).
> **Findings:** P1 to P8 in [findings.md](./findings.md)
> **Goal:** each page answers one question, and each name has one meaning.

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `integration-train`, one commit group per parent task |
| **Branch** | `feat/experience-navigation`, `feat/experience-runs-and-home`, `integration/experience-pages` |
| **PR base** | Stacked: #65 on `main`, #66 on #65, #67 on #66 |
| **Notes** | ASAP Sprint 3 changed the registry detail first (#61). ASAP Sprint 2 is postponed, so there is no Playground page to link. |

## Names

| Today | New name | Why |
| ----- | -------- | --- |
| Registry, ASAP Agent Registry, `/marketplace` | Agent registry, `/registry` (with a redirect) | One name in the menu, the title and the URL |
| Connector Registry | Connectors | "Registry" means only the agent registry |
| Agent Builder (product), Open Agentic Flow (domain) | Agent Builder (decided in Sprint 2) | The page title, the menu and the domain disagree. The domain did not change |

## Navigation

Nine links at one level become three groups. The order follows the work.

| Group | Links |
| ----- | ----- |
| Build | Home, Workflows (the builder), Agents, Templates |
| Run | Runs. The Playground comes with ASAP Sprint 2 |
| Connect | Agent registry, Connectors, MCP servers, Tools |

Settings moves to the user menu and to the bottom of the sidebar.

## Decisions of 2026-12-24

- **Connectors and MCP servers:** a workflow does not use these connections. Each page says so at the top. The app does not get "Test" and "Reconnect" buttons for a connection that nothing uses.
- **Agents:** a workflow keeps its own copy of an agent, not a link. Each agent has the button "Use in a workflow". It creates a workflow of three steps (Start, a copy of the agent, End) and opens the builder.

## Tasks

- [x] 1.0 Navigation and titles
  - [x] 1.1 Groups and names as in the tables (`src/components/sidebar.tsx`). Mark the current link with `aria-current="page"`.
  - [x] 1.2 Each page exports its own `metadata.title`, with a template in `src/app/layout.tsx`. Today all pages have the same title. Remove `generator: "v0.app"`, and rename `my-v0-project` in `package.json`.
  - [x] 1.3 On a phone, the top bar shows the name of the page.
  - [x] 1.4 One command menu for the whole app (⌘K): pages, workflows, agents. It uses the same component as the builder palette. In the builder, ⌘K opens the builder palette, which has the same links after its own commands.

- [x] 2.0 Home
  - **Acceptance criteria:** a user who comes back can continue the last workflow with one click, and sees whether the last runs worked.
  - **What**: move the agent list to `/agents`. Home has three parts: "Continue" (last 3 workflows, with status of the last run and a Run button), "Recent runs" (last 5), "Start something" (new workflow, template, registry agent). Remove the large number tiles. A new user sees only "Start something".
  - **File**: `src/app/page.tsx` (modify), `src/app/agents/page.tsx`, `src/components/home.tsx` (create)

- [x] 3.0 Agent registry
  - **What**: remove tags that repeat the category. The card answers three questions from fields that the registry already has: what the agent does (`skills`), what it needs (`auth.schemes`) and how fast it answers (`sla`). The primary action of the detail stays "Open in builder" (#61). "Add to workflow" waits for Sprint 3 task 8.0. On 2026-12-24 no agent of the public registry had the fields `auth` and `sla`. The card shows these answers only when the fields exist. Sprint 2 already removed the animated paths behind the header (V2).

- [x] 4.0 Connectors and MCP servers
  - [x] 4.1 Brand icons as SVG files in `public/connectors/` in place of emoji. The files come from Simple Icons (CC0). Each logo has one color, the color of the text.
  - [x] 4.2 Connected items come first. Words in place of raw values: "Sign in with Google" for `oauth2`, "API key" for `api_key`.
  - [x] 4.3 "Disconnect" says what the user loses. "Test", "Reconnect" and the list of workflows are not in this sprint.
  - [x] 4.4 MCP: replace the browser `confirm()` with `AlertDialog`. Show the tools of the server and the time of the last contact.

- [x] 5.0 Templates
  - [x] 5.1 Each card shows a small picture of its graph, made from its data. This tells more than an icon and a paragraph.
  - [x] 5.2 Remove the invented "245 uses" numbers, and the "Popular" block that repeats the same cards.
  - [x] 5.3 "Use template" shows a loading state, then opens the builder with the new workflow.

- [x] 6.0 Run details
  - **File**: `src/app/runs/[id]/page.tsx` (create)
  - **What**: input, result, and a time line of the steps. "Open in builder" shows the same run on the canvas. "Run again" uses the same input. Filters for status and workflow. Group the list by day.

- [x] 7.0 Setup and text
  - [x] 7.1 Setup page: remove "Vars in the v0 sidebar", and link to a file that exists. Say the name of each missing variable and where to set it (`setup-client.tsx`).
  - [x] 7.2 (The text was gone from the code before this sprint.) Builder without a workspace: remove "create a Project Workspace first via the main Dashboard", because that feature does not exist. Create the workspace, or show the setup link.
  - [x] 7.3 Delete dialogs name the item and say what else stops. For an agent: "A workflow that has a copy of it keeps that copy." The app cannot count these workflows, because a copy has no link to its agent. All five dialogs use `src/components/ui/confirm-dialog.tsx`.

- [x] 8.0 Phone layout
  - **Acceptance criteria:** at 390 px no page scrolls sideways, and no tab is cut.
  - **File**: `runs-history.tsx`, `tools-library.tsx`, `settings-panel.tsx`, `registry-content.tsx`, `connector-registry.tsx` (modify)
  - **Verify**: `e2e/phone.spec.ts` compares `scrollWidth` with `clientWidth` on each page at 390 px, with long names.

## Exit criteria

- [x] The names in the menu, the page title and the URL are the same on each page. Two URLs keep a shorter word: `/builder` (Workflows) and `/mcp` (MCP servers).
- [x] No page shows an invented number, name or status.
- [x] The phone test is in CI.

## What this sprint leaves out

- The Playground link. It comes with ASAP Sprint 2.
- "Add to workflow" in the registry. It needs the ASAP node (Sprint 3 task 8.0).
- "Test" and "Reconnect" for a connection, and the list of the workflows that use it. They need a step that uses a connection.
