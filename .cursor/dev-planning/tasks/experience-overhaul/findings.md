# Findings

Evidence for the plan in this folder. Date of the review: 2026-12-21. Code: `main` at `6b20736`.

How to read the evidence column:

- `run`: seen in the running app, with a script that repeats the action. The app was a local copy with a file in place of Supabase and a fixed answer in place of the model.
- `build`: seen in a production build of the same code.
- `code`: read in the code only.

Nothing in this review touched the production site or its data.

## S. Security and data

| ID | What happens | Evidence | Task |
| -- | ------------ | -------- | ---- |
| S1 | `GET`, `PATCH` and `DELETE` on `/api/agents/[id]` work without a session. A request with no cookie changed the system prompt of an agent, and another one deleted an agent. Both answered 200. | `build`, `src/app/api/agents/[id]/route.ts` | 0/1.0 |
| S2 | All users share one list of agents, in the memory of the server process. A new agent exists only in the process that created it, so it disappears after a deployment or a restart. | `run` with two processes, `src/lib/store.ts` | 0/2.0 |
| S3 | `GET /api/connections` returns the API keys that users typed in clear text. The OAuth tokens in the answer are invented by the server, so no real token leaves. The handler asks for a session but does not filter by user. | Key in the answer: `run`. No filter: `code`, `src/app/api/connections/route.ts` | 0/3.0 |
| S4 | An MCP server with an address that does not exist becomes "connected". The connection test gives a random result: `{"success":false,"message":"Connection successful"}`. | `run`, `src/lib/mcp-client.ts`, `src/lib/connector-store.ts` | 0/4.0 |

## T. Trust

| ID | What happens | Evidence | Task |
| -- | ------------ | -------- | ---- |
| T1 | No toast from the builder or the connectors page ever appears. Three files send them to a Radix toaster that no page renders. This hides "Version saved" and every "Database Error". | `run`, `builder-canvas.tsx:44`, `export-import-dialog.tsx:8`, `connector-registry.tsx:14` | 1/1.0 |
| T2 | Run and Save are outside the visible toolbar on common screens. At 1280 and 1440 px both are hidden, at 1680 px Save is hidden. The canvas is 416, 576 and 816 px wide at these sizes. On a phone it is 0 px. | `run`, `builder-canvas.tsx:473` | 1/2.0, 3/7.0 |
| T3 | The builder ignores `?workflow=` and opens the first workflow. "Use Template" then shows a different workflow. No screen can list, switch, rename or delete workflows. | `run` | 1/3.0 |
| T4 | Settings shows "Settings saved successfully" and sends no request. The values return to the defaults after a reload. | `run`, `settings-panel.tsx:71` | 1/9.0 |
| T5 | The runs page shows hard-coded runs. Real workflow runs never appear there. "Run Agent" opens this page and runs nothing. | `run`, `runs-history.tsx:33` | 1/8.0 |
| T6 | `/` and `/tools` crash when their API gives a 500. Six files read the answer without a look at the status. | `run`, `agents-dashboard.tsx:36` | 1/4.0 |
| T7 | A click on a tool checkbox in the agent dialogs changes it two times, so nothing changes. | `run`, `create-agent-dialog.tsx:173` | 1/11.1 |
| T8 | In the light theme, the text and border of "Sign in with GitHub" are white on white. A visitor with no session sees the full app menu. | `build`, `src/lib/auth-styles.ts` | 1/11.2, 1/11.3 |
| T9 | Text in the properties panel disappears when the user selects another node. The panel closes after a save, an add or a duplicate. | `run`, `node-properties-panel.tsx:82` | 1/5.0 |
| T10 | A user can select a connection but cannot delete it. The code for the save also drops the labels of all connections. | Delete: `run`. Labels: `code`, `workflow-to-reactflow.ts` | 1/6.0 |
| T11 | The guardrail always passes. Approval, MCP and file search do no work, and the log shows a green success. | `code`, `workflow-executor.ts` | 1/10.0 |
| T12 | A saved version does not appear in the list until a reload. Delete has no question and no undo. Restore has an eye icon, which looks like a preview. | `run`, `version-history-panel.tsx` | 1/7.0 |
| T13 | These fail with no message: add MCP server, connect a connector, start OAuth (the button loads forever), delete an agent, save node properties. | `run` | 1/4.3 |
| T14 | Profile and Settings in the user menu, and "Manage" on a connector, do nothing. "Attention 0" is a fixed number. | Menu: `run`. Others: `code` | 1/9.0, 1/11.6 |
| T15 | In the builder, ⌘C does not copy selected text. ⌘K does not open from a field. | `run` | 1/11.4 |
| T16 | The model field is empty for template nodes, because `openai/gpt-4o` is not in the list. Four files have their own list of models. | `run` | 1/11.5 |

## B. Builder

| ID | What happens | Evidence | Task |
| -- | ------------ | -------- | ---- |
| B1 | A condition cannot choose. It takes the first connection for each text that is not "true". The billing message in the template "Customer Support" went to Technical Support. | `run`, `workflow-executor.ts` | 3/3.0 |
| B2 | Connections have labels in the data, but the canvas does not show them and no field edits them. | `run` | 3/3.2 |
| B3 | The canvas shows nothing during a run. After the run, 0 nodes and 2 of 4 connections are marked, and those keep moving. | `run`, `use-builder-execution-highlight.ts` | 3/4.0 |
| B4 | Auto layout stacks nodes from top to bottom, but the handles are left and right. The lines go behind the nodes. | `run`, `auto-layout.ts` | 3/2.2 |
| B5 | Template nodes are 320 px wide with 250 px between them, so they overlap. The first view opens at 40% zoom. | `run`, `workflow-templates.ts` | 3/2.0 |
| B6 | The run panel covers the Save button. Log cards go past its right edge. Steps show ids such as `node-1`. The result looks like any other log line. | `run`, `execution-monitor.tsx` | 3/4.4 |
| B7 | An empty canvas gives no first step. | `run` | 3/5.1 |
| B8 | A left drag on the empty canvas does nothing. | `run` | 3/6.1 |
| B9 | An agent node has no field for tools, but the data model has it. | `run` | 3/5.4 |
| B10 | "Add Comment, Coming soon" is in the menu. | `run` | 3/5.5 |
| B11 | Node colors do not show the type. Connections use nine other colors that no node has. | `code`, `workflow-types.ts:90` | 2/2.0, 2/3.0 |
| B12 | The name of the workflow is cut and cannot change. "Save", "Save Version" and "Save Changes" mean three different things. | `run` | 1/3.3, 1/5.3 |

## D. Design system

| ID | What happens | Evidence | Task |
| -- | ------------ | -------- | ---- |
| D1 | 31 files in `src/components/ui/`, about 3,700 lines, have no importer: accordion, aspect-ratio, breadcrumb, button-group, calendar, carousel, chart-container-with-nonce, collapsible, context-menu, drawer, field, form, hover-card, input-group, input-otp, item, kbd, menubar, navigation-menu, pagination, popover, progress, radio-group, resizable, sidebar, slider, spinner, table, toaster, toggle-group, use-toast. | `code` | 2/5.0 |
| D2 | There is no token for success, warning or info. Pages use raw green, red, blue, emerald and rose. "Completed" and "Connected" use the brand color. | `code` | 2/2.0 |
| D3 | The dark theme gives the page, the cards and the menus the same color. Opacity values do the separation: `border-border/80` appears 58 times, and muted text has 6 levels. | `code`, `globals.css` | 2/6.0 |
| D4 | Icons and colors of nodes are defined in 4 places. | `code` | 2/3.0 |
| D5 | Pages have 4 different frames and 4 different filter bars. | `run` | 2/4.0 |
| D6 | There are 3 durations and 3 spring settings, with no token. `transition-all duration-500` is on node icons. | `code` | 2/6.0 |
| D7 | The accent picker has no indigo, so the user cannot return to the default. It does not show the selected color. | `run` | 2/7.0 |
| D8 | The design system document forbids changes to the builder. | `code`, section 7 | 2/1.2 |
| D9 | The visual test for the light theme tests the dark theme, because the app ignores the setting of the browser and starts in dark. The repository has no baseline images. | `run`, `e2e/design-system-vrt.spec.ts` | 2/8.2 |
| D10 | `check:design-system` passes, but it misses green, red, blue and emerald classes, `text-white`, `from-zinc-950`, inline styles, and classes on the second line of a `cn()` call. CI does not run it. | `run` with a test file, `scripts/design-system/check.mjs` | 2/8.1, 2/8.3 |
| D11 | Two details never appear: the dots of the canvas (contrast 1.05:1 in dark, 1:1 in light) and the dot pattern of the home cards (the CSS is not valid). | `run`, `builder-canvas.tsx:638`, `bento-grid.tsx:46` | 2/2.4 |

## P. Pages

| ID | What happens | Evidence | Task |
| -- | ------------ | -------- | ---- |
| P1 | Nine menu links are at one level. "Registry" means two different pages. | `run` | 4/1.0 |
| P2 | Each page has the same title, "Agent Builder - AI Agent Platform". | `run` | 4/1.2 |
| P3 | The number tiles on the home page are larger than the content. | `run` | 4/2.0 |
| P4 | Connector icons are emoji. The cards show raw values such as `oauth2`. | `run` | 4/4.0 |
| P5 | Template cards show invented numbers of uses. "Popular" repeats the cards of the list. | `code`, `workflow-templates.ts` | 4/5.0 |
| P6 | The setup page speaks about "the v0 sidebar" and a file that does not exist. The builder asks for a feature that does not exist. | `run`, `code` | 4/7.0 |
| P7 | At 390 px three pages scroll sideways: runs by 54 px, tools by 21 px, settings by 87 px. Tabs are cut on three pages. | `run` | 4/8.0 |
| P8 | On a phone the top bar has no page name. | `run` | 4/1.3 |

## A. Access

| ID | What happens | Evidence | Task |
| -- | ------------ | -------- | ---- |
| A1 | In the dark theme, the text of the default button has a contrast of 3.7:1, and the text of the delete button has 3.0:1. The minimum is 4.5:1. Muted text with opacity goes down to 2.1:1 in dark and 1.7:1 in light. Muted text on the light sidebar has 4.3:1. Four of the five accent colors fail with white text, amber with 2.3:1. | `run` with axe, and computed from `globals.css` | 2/2.0, 2/6.0, 2/7.0 |
| A2 | axe finds fields with no name on runs, settings and in the agent dialogs (6 fields), and tabs with no panel on the registry. | `run` with axe | 5/1.0 |
| A3 | A user cannot connect nodes with the keyboard. Rows of runs and MCP servers are not reachable with the keyboard. Ctrl+K does nothing. | `run` | 5/2.0 |
| A4 | After Escape in "New Agent", the focus goes to the page body. Version history does not take the focus and does not close with Escape. | `run` | 5/2.4, 5/2.5 |
| A5 | The code has no support for "reduce motion". The registry animation continues with the setting on. | `run` | 5/3.0 |
| A6 | Almost every control is below 44 px on a phone. The two switches in settings are 32 by 18 px. | `run` | 5/5.0 |

## V. Speed

| ID | What happens | Evidence | Task |
| -- | ------------ | -------- | ---- |
| V1 | The sign-in page loads 227 KB of three.js for a background that is behind an opaque layer. | `build`, `login-client.tsx` | 5/4.1 |
| V2 | The registry animates four lines without a stop, also behind an opaque layer. | `run`, `src/app/marketplace/page.tsx:21` | 5/4.2 |
| V3 | The registry has 565 elements with a blur filter, and uses about 8% of the main thread at rest. The other pages use less than 1%. | `run`, development server | 5/4.3 |
| V4 | Each page loads 268 KB (gzip) of shared JavaScript. The first load goes from 270 KB (builder, before its canvas) to 330 KB (home). | `build` | 5/4.5 |

## What the review did not cover

- The production site, and real answers from a model.
- Supabase with real data and its access rules.
- Safari and Firefox. All tests ran in Chromium.
- A screen reader. axe finds missing names, but it does not replace a person with VoiceOver.
- Two real accounts at the same time (see S3).
