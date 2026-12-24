# Sprint 3: The builder

> **Status:** Queued. Sprint 2 is on `main`. Nothing blocks the start: [ASAP Sprint 3](../asap-runtime-integration-agentic/sprint-3-marketplace-builder-and-observability.md) is on `main` since 2026-12-24, and this sprint does not wait for ASAP Sprint 2. Bring `main` into the branch first. The branch exists and has only documents.
> **Findings:** B1 to B12 in [findings.md](./findings.md)
> **Goal:** the graph shows what the workflow does and what the run is doing. This is the part of the product that no other page can give.

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `integration-train` |
| **Branch** | `integration/builder-experience` |
| **PR base** | `main`, one draft PR for the train. Review each parent task as its own commit group. |
| **Notes** | The execute route changes in 4.1 build on the `correlation_id` work of ASAP Sprint 3 task 3.1. |

## Checked against the code on 2026-12-23 (`c1c7b57`)

- `builder-canvas.tsx` has 697 lines. The limit is 800, so new parts of the canvas go in their own files.
- Task 3.1: `tests/lib/workflow-executor.test.ts` exists, so the task adds to it.
- Task 3.1: two templates need a branch with the label `else`. The classifier of "Customer Support" can answer "general", and the analyzer of "Content Moderation" can answer "unsafe". No branch has these labels, so the new rule fails the run.
- Task 3.2: the line already shows its label and has a Delete button. The editor for the label is missing.

## Target layout

```text
┌──────────────────────────────────────────────────────────────────┐
│ [Customer Support ▾]  Saved         ↶ ↷  ⋯   History  Save  ▶ Run │  one bar, always visible
├────┬───────────────────────────────────────────────┬─────────────┤
│ +  │                                               │ Properties  │  opens with a selection,
│    │   Start ──▶ Classifier ──▶ Route              │ of the node │  closes without one
│    │                             ├ technical ──▶ … │             │
│    │                             └ billing ────▶ … │             │
├────┴───────────────────────────────────────────────┴─────────────┤
│ Run  ✓ Completed  4.2 s   Result: "Your invoice…"      [Steps ▾]  │  docked, opens with Run
└──────────────────────────────────────────────────────────────────┘
```

The canvas gets the full width when nothing is selected and nothing runs. At 1440 px the canvas is 576 px wide today. The target is 1,100 px or more.

## Tasks

- [ ] 1.0 Give the space to the canvas
  - **Acceptance criteria:** at 1440 px with nothing selected, the canvas is 1,100 px wide or more.
  - [ ] 1.1 Node list as a narrow rail with a "+" button. The button opens a searchable list over the canvas. Drag and drop from the list stays (`node-sidebar.tsx`).
  - [ ] 1.2 Properties panel opens only with a selection. It lies over the canvas and does not change its size (`node-properties-panel.tsx`).
  - [ ] 1.3 In the builder, the app sidebar starts collapsed (`src/components/sidebar.tsx`).

- [ ] 2.0 Make the graph readable
  - **Acceptance criteria:** a template opens with every node visible, no overlap, and text at 75% zoom or more on a 1440 px screen.
  - [ ] 2.1 Smaller nodes: 220 px wide, with icon, name and one line of detail. The description moves to the properties panel (`canvas-node.tsx`).
  - [ ] 2.2 Auto layout from left to right
    - **File**: `src/lib/auto-layout.ts` (modify), `tests/lib/auto-layout.test.ts` (create)
    - **What**: put the levels on the x axis. Use the real node size. Keep children in their frame.
    - **Why**: handles are left and right, but the layout stacks nodes from top to bottom, so lines run behind the nodes (B4).
    - **Verify**: for each template, no two nodes overlap, and each connection goes to a larger x.
  - [ ] 2.3 Set the positions of the 5 templates with the new layout (`src/lib/workflow-templates.ts`).
  - [ ] 2.4 Fit the view with `minZoom: 0.75` after a workflow opens, after auto layout, and after an import. If the graph is larger, start at the Start node.
  - [ ] 2.5 Add `MiniMap` from `@xyflow/react` for graphs with more than 12 nodes. This closes the open item in `builder-state-of-art-plan.md`.

- [ ] 3.0 Make conditions work
  - **Acceptance criteria:** in the template "Customer Support", the message "My invoice is wrong" goes to Billing Support Agent.
  - [ ] 3.1 Rule for the branch
    - **File**: `src/lib/workflow-executor.ts` (modify), `tests/lib/workflow-executor.test.ts` (create)
    - **What**: the branch whose label appears as a word in the last output wins. If no label matches, the run takes the branch with the label `else`. If there is no `else`, the run fails and names the output and the labels.
    - **Why**: the executor understands only the word "true" and takes the first connection for all other text (B1). The labels are already in the templates, so stored workflows keep their data. No code from a user runs on the server.
  - [ ] 3.2 Labels on connections
    - **File**: `src/components/builder/edges/gradient-edge.tsx` (modify)
    - **What**: show the label on the line. A click on it opens a small editor with the label and Delete. A new connection from a condition asks for its label.
  - [ ] 3.3 Properties of the condition node: a list of its branches with their targets, in place of the free text field that nothing evaluates.
  - [ ] 3.4 Stop a run that goes in a circle
    - **Status**: PR #59 (2026-12-24) fails the run at the first step that comes back, because no condition can choose yet. After task 3.1 a loop can be useful, so replace that rule with the fixed number of steps below.
    - **File**: `src/lib/workflow-executor.ts` (modify), `tests/lib/workflow-executor.test.ts` (modify)
    - **What**: fail the run after a fixed number of steps, and name the steps of the circle.
    - **Why**: two connected steps that point at each other never end. With steps that do no real work, the run also blocks the server for every user: a test counted 20,000 updates before a timer of 1 ms could fire. The same happens at `6b20736`.

- [ ] 4.0 Show the run on the canvas
  - **Acceptance criteria:** during a run the user sees which node works now, which are done and which failed, with no need to open the log.
  - [ ] 4.1 Send progress
    - **File**: `src/app/api/workflows/[id]/execute/route.ts` (modify)
    - **What**: answer with a stream, one JSON line per update. `WorkflowExecutor` already calls `onUpdate` for each step. Keep the single JSON answer for clients that do not ask for the stream.
    - **Verify**: an API test reads two or more updates before the end.
  - [ ] 4.2 Node states
    - **File**: `src/components/builder/canvas-node.tsx`, `use-builder-execution-highlight.ts` (modify)
    - **What**: waiting (normal), running (`--info` ring and spinner in the icon place), done (check mark), failed (`--destructive` ring and icon), not reached (60% opacity). Log the real ids of Start and End, not "start" and "end".
  - [ ] 4.3 Lines: only the line into the running node moves. It stops when the run ends.
  - [ ] 4.4 Docked run panel
    - **File**: `src/components/builder/execution-monitor.tsx` (modify)
    - **What**: at the bottom of the canvas, not over the toolbar. The result comes first, as text with a copy button. The steps come second, with node names in place of ids. A click on a step selects the node. A failed step has the reason and "Open node".
  - [ ] 4.5 ⌘Enter runs the workflow. Add Run to the command palette. The input keeps the last message.

- [ ] 5.0 Teach the first minute
  - **Acceptance criteria:** a new user gets from an empty canvas to a result with no help text outside the canvas.
  - [ ] 5.1 Empty canvas: three choices in the center: "Start with an agent" (adds Start, Agent and End, connected), "Use a template", "Import" (`builder-canvas.tsx`).
  - [ ] 5.2 Add from a node: a "+" on the output of a selected node opens the node list. The new node comes to the right and is connected.
  - [ ] 5.3 Check before a run: no Start, a node with no input, an agent with no prompt, a condition with one branch. Each message has a link that selects the node (`src/lib/builder/validate-workflow.ts`, create, with a test).
  - [ ] 5.4 Agent node: add the tools field, which the data model already has. A run ignores the tools today. The run calls `calculate` only, because the other four tools give invented answers. The field shows those four with the "Simulated" tag, and the run does not call them (decision 8).
  - [ ] 5.5 Remove "Add Comment, Coming soon" from the context menu.

- [ ] 6.0 Canvas controls that people know
  - [ ] 6.1 A drag on the empty canvas moves it. Shift and drag selects an area. Today a left drag does nothing.
  - [ ] 6.2 Keyboard: Tab goes through the nodes in the order of the flow, and Escape clears the selection. Enter and the arrow keys already work, so keep them. Sprint 5 task 2.0 adds connections with the keyboard.
  - [ ] 6.3 `?` shows the list of shortcuts.

- [ ] 7.0 Phone
  - **Acceptance criteria:** at 390 px the user can open a workflow, look at it, run it and read the result.
  - **What**: no side panels, no edit. A line at the top says "Open on a larger screen to edit". Today the canvas is 0 px wide on a phone (T2).

- [ ] 8.0 ASAP agent as a node
  - **What**: a node of the external family that calls an agent from the registry. "Add to workflow" on a registry agent creates it. This uses the link and the banner of ASAP Sprint 3 tasks 1.1 and 2.1, and does its optional task 2.2.
  - **Why**: the registry is what this product has and other builders do not. Today it is not connected to the canvas.
  - **Notes**: needs its own short spec for authentication and errors before code starts.

## Exit criteria

- [ ] An e2e test builds a workflow from an empty canvas, runs it, and reads the result.
- [ ] An e2e test runs "Customer Support" with two messages and gets two different branches.
- [ ] `builder-canvas.tsx` stays below 800 lines, which is the rule from Hardening 0.5.
- [ ] The app has images for running, done and failed states in both themes.
