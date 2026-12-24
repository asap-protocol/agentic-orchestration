# Sprint 1: The interface tells the truth

> **Status:** Done. Merged to `main` in PR #56, 2026-12-22.
> **Findings:** T1 to T16 in [findings.md](./findings.md)
> **Goal:** every action gives an honest result on screen, and no work is lost.

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `standalone`, one PR per parent task |
| **Branch** | `fix/<task-name>` |
| **PR base** | `main` |
| **Notes** | Merge 3.0 before ASAP Sprint 3 task 2.1, because both read `searchParams` in `src/app/builder/page.tsx`. |

### Notes

- Each bug starts with a failing test. Use Vitest for logic, and Playwright in `e2e/` for behavior on screen.
- Every PR in this sprint stays below 10 files and 300 changed lines.

## Tasks

- [x] 1.0 Show every toast
  - **Acceptance criteria:** Save, restore, copy, paste, import, connect and every failed request in the builder show a toast.
  - [x] 1.1 Move three files to `sonner`
    - **File**: `src/components/builder/builder-canvas.tsx`, `src/components/builder/export-import-dialog.tsx`, `src/components/connector-registry.tsx` (modify), and the `ToastFn` type in the builder hooks
    - **What**: replace `useToast` with `toast` from `sonner`. Change the title "Database Error" to the action that failed, for example "Could not add the node".
    - **Why**: these files send messages to a Radix toaster that no page renders (T1).
  - [x] 1.2 Delete the second toast system
    - **File**: `src/hooks/use-toast.ts`, `src/components/ui/use-toast.ts`, `src/components/ui/toaster.tsx`, `src/components/ui/toast.tsx` (delete)
    - **Verify**: `rg "use-toast" src` finds nothing. An e2e test saves a version and sees "Version saved".

- [x] 2.0 Keep Run and Save on screen
  - **Acceptance criteria:** at 1024, 1280, 1440 and 1920 px, Run and Save are visible with both side panels open. No toolbar button needs a horizontal scroll.
  - [x] 2.1 Split the toolbar into three zones
    - **File**: `src/components/builder/builder-toolbar.tsx` (create, moved out of `builder-canvas.tsx`)
    - **What**: name on the left. Undo, redo and a "More" menu in the middle. Version history, Save version and Run on the right, never inside a scroll area. Move zoom, fit and auto layout to a control at the bottom left of the canvas.
    - **Why**: at 1440 px the toolbar hides Fit, Version history, Run and Save (T2).
    - **Pattern**: `src/components/ui/dropdown-menu.tsx`
    - **Verify**: an e2e test compares the box of Run and Save with the viewport at the four widths.

- [x] 3.0 Open the workflow that the user chose
  - **Acceptance criteria:** `/builder?workflow=<id>` opens that workflow, also right after "Use Template". The user can switch, rename, create, duplicate and delete workflows.
  - [x] 3.1 Read the URL
    - **File**: `src/app/builder/page.tsx`, `src/components/builder/builder-client.tsx`, `src/components/builder/builder-canvas.tsx` (modify)
    - **What**: read `workflow` from `searchParams` and pass it as the first id. An unknown id shows "This workflow does not exist" with a link to the list. Write the id to the URL when the workflow changes.
    - **Why**: the builder always opens the first workflow of the list (T3).
  - [x] 3.2 Refresh the list after a copy from a template
    - **File**: `src/components/templates-library.tsx` (modify)
    - **What**: call `mutate("/api/workflows")` before the navigation.
  - [x] 3.3 Add the workflow menu
    - **File**: `src/components/builder/workflow-switcher.tsx` (create)
    - **What**: a combobox on the workflow name with search, New, Rename, Duplicate and Delete. Delete asks first and names the workflow. The API routes already exist.
    - **Pattern**: `src/components/ui/command.tsx` inside `popover.tsx`

- [x] 4.0 Handle failed requests on every page
  - **Acceptance criteria:** with every API route at 500, no page crashes, and each page shows what failed and a "Try again" button.
  - [x] 4.1 One fetcher
    - **File**: `src/lib/fetcher.ts` (create), and the 6 files with a local `fetcher` (modify)
    - **What**: throw when `res.ok` is false, with the status and the `error` text. Move the one from `builder-canvas.tsx`, which already does this.
    - **Why**: `/` and `/tools` crash on a 500 (T6).
  - [x] 4.2 An error state and an error page
    - **File**: `src/components/ui/error-state.tsx`, `src/app/error.tsx`, `src/app/not-found.tsx` (create)
    - **Pattern**: `src/components/ui/empty-state.tsx`, `src/app/marketplace/error.tsx`
  - [x] 4.3 Report failed writes
    - **File**: `add-mcp-server-dialog.tsx`, `add-connection-dialog.tsx`, `agents-dashboard.tsx`, `node-properties-panel.tsx`, `version-history-panel.tsx` (modify)
    - **What**: when a write fails, keep the dialog open, keep the typed values, and show the reason next to the action. The OAuth button leaves the loading state.
    - **Why**: five write actions fail with no message (T13).

- [x] 5.0 Stop losing edits in the builder
  - **Acceptance criteria:** text that a user types in the properties panel is never lost without a message.
  - [x] 5.1 Save node properties by themselves
    - **File**: `src/components/builder/node-properties-panel.tsx` (modify)
    - **What**: save 600 ms after the last key, and also when the selection changes or the panel closes. Remove the "Save Changes" button. Show "Saving", "Saved" or "Not saved. Try again" in the toolbar. Each save adds one undo step.
    - **Why**: a click on another node deletes the text with no message (T9).
  - [x] 5.2 Keep the selection after a change
    - **File**: `src/components/builder/builder-canvas.tsx` (modify)
    - **What**: when the server data replaces the nodes, copy `selected` from the current nodes. Select a node after the user adds or duplicates it.
  - [x] 5.3 Name the saves
    - **What**: graph edits save by themselves. "Save version" is the only save button. ⌘S saves a version.

- [x] 6.0 Repair connections
  - **Acceptance criteria:** the user can delete a connection with Delete, with Backspace, and with a button on the connection. Undo restores it with its label.
  - [x] 6.1 Keep the label
    - **File**: `src/lib/builder/workflow-to-reactflow.ts` (modify)
    - **What**: carry `label` in both directions. Do this before 6.2, because the delete sends the full list and removes every label today.
    - **Verify**: extend `tests/lib/workflow-to-reactflow.test.ts` with a round trip.
  - [x] 6.2 Delete the selected connections
    - **File**: `src/components/builder/builder-canvas.tsx`, `src/components/builder/edges/gradient-edge.tsx` (modify)
    - **What**: include selected edges in the Delete key handler. Show a small button at the middle of a selected edge.

- [x] 7.0 Make versions safe
  - **Acceptance criteria:** a saved version appears at once. Delete asks first. Restore says what it replaces.
  - **File**: `src/components/builder/version-history-panel.tsx`, `src/components/builder/hooks/use-builder-graph-mutations.ts` (modify)
  - **What**: mutate the versions key after a save. Ask before a delete, because the delete is final. Replace the eye icon with the text "Restore". Before a restore, save the current state as a version, then show a toast with "Undo".
  - **Why**: T12.

- [x] 8.0 Show real runs
  - **Acceptance criteria:** a workflow run appears in `/runs` within one refresh. The page has no invented row.
  - [x] 8.1 Read the real data
    - **File**: `src/components/runs-history.tsx` (modify)
    - **What**: delete `sampleRuns`. Read `/api/executions`. Show workflow name, status, start and duration. Link each row to its details. Support `?workflowId=`.
    - **Why**: the page shows hard-coded runs as if they were real (T5).
  - [x] 8.2 Report a failed write of a run
    - **File**: `src/lib/execution-store.ts` (modify)
    - **What**: read `error` from the insert and throw. Today a run that the database rejects disappears.
  - [x] 8.3 Remove "Run Agent" from the agent card until the playground page exists
    - **Why**: it opens the runs page and runs nothing. ASAP Sprint 2 task 4.0 creates `/playground`. After that, the button opens `/playground?agentId=<id>`.

- [x] 9.0 Remove the settings that do nothing
  - **Acceptance criteria:** each control on `/settings` changes something that is still changed after a reload.
  - **File**: `src/components/settings-panel.tsx` (modify), `src/components/user-menu.tsx` (modify)
  - **What**: keep Appearance. Remove the General, API and Notifications tabs, and the sentence "API keys are stored securely and encrypted". Point the Settings item of the user menu to `/settings`, and remove the Profile item. Add a name for screen readers to the avatar button.
  - **Why**: Save shows a success message and sends no request (T4).

- [x] 10.0 Say when a step is simulated
  - **Acceptance criteria:** a user can see on the canvas, in the log and in the run result that a step did not do real work.
  - **File**: `src/lib/workflow-executor.ts`, `src/components/builder/canvas-node.tsx`, `src/components/builder/node-sidebar.tsx` (modify)
  - **What**: add `simulated: true` to the logs of guardrail, approval, MCP and file search. Show the tag "Simulated" on those nodes. Use a warning color, not a success color.
  - **Why**: the guardrail always passes, and the approval step approves itself (T11).

- [x] 11.0 Repair small controls
  - [x] 11.1 Tool checkbox in the agent dialogs: one click changes it once. Use a `label` around the row and remove the `onClick` of the parent (`create-agent-dialog.tsx`, `edit-agent-dialog.tsx`) (T7).
  - [x] 11.2 Sign-in page in the light theme: replace the fixed white text and border in `src/lib/auth-styles.ts` with tokens (T8).
  - [x] 11.3 Hide the sidebar when there is no session (`src/app/layout.tsx`) (T8).
  - [x] 11.4 Do not take ⌘C when the user has selected text or the focus is in a field. Let ⌘K work from a field (`builder-canvas.tsx`) (T15).
  - [x] 11.5 Model select: one list in `src/lib/models.ts` with the ids that the executor accepts. Use it in the 4 files with their own list. Template nodes then show their model (T16).
  - [x] 11.6 Connector card: remove the "Manage" button until it has an action. Dashboard: remove the fixed "Attention 0" tile (T14).

## What changed from the plan

- 2.1: Import and Export are in the menu of the workflow name. There is no "More" menu, because nothing else needed it.
- 4.1: the shared fetcher is `src/lib/fetch-json.ts`.
- 6.0: the browser now sends the changes of the builder one at a time. Two at the same moment lost one of them, because each route reads and writes the whole workflow.
- 6.2: the delete sends the id of the connection to a new route, `DELETE /api/workflows/[id]/connections/[connectionId]`, not the full list.
- 11.5: GPT-4 Turbo, Claude Sonnet 4 and Claude 3.5 Haiku are not on the gateway any more. Saved agents and nodes with these models now use GPT-4o, Claude Sonnet 5.6 and Claude Haiku 5.5.
- CI runs the browser tests without the visual tests ("Design System VRT"), because the repo has no baseline images for them.

## Exit criteria

- [x] An e2e test covers each of T1, T2, T3, T5, T6, T7, T9, T10 and T12.
- [x] CI runs `pnpm run test:e2e:ci` and `pnpm run check:design-system`. Today it runs neither.
- [x] `pnpm run check` is green.
