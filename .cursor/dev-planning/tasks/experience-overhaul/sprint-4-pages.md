# Sprint 4: Pages and navigation

> **Status:** Queued. Starts after Sprint 2. It can run at the same time as Sprint 3.
> **Findings:** P1 to P8 in [findings.md](./findings.md)
> **Goal:** each page answers one question, and each name has one meaning.

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `standalone`, one PR per parent task |
| **Branch** | `feat/pages-<task-name>` |
| **PR base** | `main` |
| **Notes** | 3.0 waits for the ASAP S2 and S3 train, which changes the registry detail. |

## Names

| Today | New name | Why |
| ----- | -------- | --- |
| Registry, ASAP Agent Registry, `/marketplace` | Agent registry, `/registry` (with a redirect) | One name in the menu, the title and the URL |
| Connector Registry | Connectors | "Registry" means only the agent registry |
| Agent Builder (product), Open Agentic Flow (domain) | One name. The user decides | The page title, the menu and the domain disagree |

## Navigation

Nine links at one level become three groups. The order follows the work.

| Group | Links |
| ----- | ----- |
| Build | Home, Workflows (the builder), Agents, Templates |
| Run | Runs, Playground (from ASAP Sprint 2) |
| Connect | Agent registry, Connectors, MCP servers, Tools |

Settings moves to the user menu and to the bottom of the sidebar.

## Tasks

- [ ] 1.0 Navigation and titles
  - [ ] 1.1 Groups and names as in the tables (`src/components/sidebar.tsx`). Mark the current link with `aria-current="page"`.
  - [ ] 1.2 Each page exports its own `metadata.title`, with a template in `src/app/layout.tsx`. Today all pages have the same title. Remove `generator: "v0.app"`, and rename `my-v0-project` in `package.json`.
  - [ ] 1.3 On a phone, the top bar shows the name of the page.
  - [ ] 1.4 One command menu for the whole app (⌘K): pages, workflows, agents. It uses the same component as the builder palette.

- [ ] 2.0 Home
  - **Acceptance criteria:** a user who comes back can continue the last workflow with one click, and sees whether the last runs worked.
  - **What**: move the agent list to `/agents`. Home has three parts: "Continue" (last 3 workflows, with status of the last run and a Run button), "Recent runs" (last 5), "Start something" (new workflow, template, registry agent). Remove the large number tiles. A new user sees only "Start something".
  - **File**: `src/app/page.tsx` (modify), `src/app/agents/page.tsx`, `src/components/home.tsx` (create)

- [ ] 3.0 Agent registry
  - **What**: remove tags that repeat the category. The card answers three questions from fields that the registry already has: what the agent does (`skills`), what it needs (`auth.schemes`) and how fast it answers (`sla`). The primary action of the detail is "Add to workflow" (Sprint 3 task 8.0). Sprint 2 already removed the animated paths behind the header (V2).

- [ ] 4.0 Connectors and MCP servers
  - [ ] 4.1 Brand icons as SVG files in `public/connectors/` in place of emoji. Follow the brand rules of each company.
  - [ ] 4.2 Connected items come first. Words in place of raw values: "Sign in with Google" for `oauth2`, "API key" for `api_key`.
  - [ ] 4.3 A connected item has "Test", "Reconnect" and "Disconnect". "Disconnect" says which workflows use it.
  - [ ] 4.4 MCP: replace the browser `confirm()` with `AlertDialog`. Show the tools of the server and the time of the last contact.

- [ ] 5.0 Templates
  - [ ] 5.1 Each card shows a small picture of its graph, made from its data. This tells more than an icon and a paragraph.
  - [ ] 5.2 Remove the invented "245 uses" numbers, and the "Popular" block that repeats the same cards.
  - [ ] 5.3 "Use template" shows a loading state, then opens the builder with the new workflow.

- [ ] 6.0 Run details
  - **File**: `src/app/runs/[id]/page.tsx` (create)
  - **What**: input, result, and a time line of the steps. "Open in builder" shows the same run on the canvas. "Run again" uses the same input. Filters for status and workflow. Group the list by day.

- [ ] 7.0 Setup and text
  - [ ] 7.1 Setup page: remove "Vars in the v0 sidebar", and link to a file that exists. Say the name of each missing variable and where to set it (`setup-client.tsx`).
  - [ ] 7.2 Builder without a workspace: remove "create a Project Workspace first via the main Dashboard", because that feature does not exist. Create the workspace, or show the setup link.
  - [ ] 7.3 Delete dialogs name the item and say what else stops, for example "Delete Research Assistant? 2 workflows use it."

- [ ] 8.0 Phone layout
  - **Acceptance criteria:** at 390 px no page scrolls sideways, and no tab is cut.
  - **File**: `runs-history.tsx`, `tools-library.tsx`, `settings-panel.tsx`, `registry-content.tsx`, `connector-registry.tsx` (modify)
  - **Verify**: an e2e test compares `scrollWidth` with `clientWidth` on each page at 390 px.

## Exit criteria

- [ ] The names in the menu, the page title and the URL are the same on each page.
- [ ] No page shows an invented number, name or status.
- [ ] The phone test is in CI.
