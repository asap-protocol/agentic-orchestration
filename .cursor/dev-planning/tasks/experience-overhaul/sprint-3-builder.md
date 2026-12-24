# Sprint 3: The builder

> **Status:** Tasks 1.0 to 7.0 are done on the branch `integration/builder-experience` (2026-12-24). The PRs are open: [#62](https://github.com/asap-protocol/agentic-orchestration/pull/62) (plans), [#63](https://github.com/asap-protocol/agentic-orchestration/pull/63) (tasks 1.0 to 3.0) and [#64](https://github.com/asap-protocol/agentic-orchestration/pull/64) (tasks 4.0 to 7.0). Task 8.0 waits for its own spec and for a real ASAP agent.
> **Findings:** B1 to B12 in [findings.md](./findings.md)
> **Goal:** the graph shows what the workflow does and what the run is doing. This is the part of the product that no other page can give.

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `integration-train` |
| **Branch** | `integration/builder-experience` |
| **PR base** | `main`, three PRs in this order: #62, #63, #64. Review each parent task as its own commit group. |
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

- [x] 1.0 Give the space to the canvas
  - **Acceptance criteria:** at 1440 px with nothing selected, the canvas is 1,100 px wide or more.
  - [x] 1.1 Node list as a narrow rail with a "+" button. The button opens a searchable list over the canvas. Drag and drop from the list stays (`node-sidebar.tsx`).
  - [x] 1.2 Properties panel opens only with a selection. It lies over the canvas and does not change its size (`node-properties-panel.tsx`).
  - [x] 1.3 In the builder, the app sidebar starts collapsed (`src/components/sidebar.tsx`).

- [x] 2.0 Make the graph readable
  - **Acceptance criteria:** a template opens with every node visible, no overlap, and text at 75% zoom or more on a 1440 px screen.
  - [x] 2.1 Smaller nodes: 220 px wide, with icon, name and one line of detail. The description moves to the properties panel (`canvas-node.tsx`).
  - [x] 2.2 Auto layout from left to right
    - **File**: `src/lib/auto-layout.ts` (modify), `tests/lib/auto-layout.test.ts` (create)
    - **What**: put the levels on the x axis. Use the real node size. Keep children in their frame.
    - **Why**: handles are left and right, but the layout stacks nodes from top to bottom, so lines run behind the nodes (B4).
    - **Verify**: for each template, no two nodes overlap, and each connection goes to a larger x.
  - [x] 2.3 Set the positions of the 5 templates with the new layout (`src/lib/workflow-templates.ts`).
  - **Result**: four of the five templates open complete at 1440 px. "Content Moderation" has seven levels and does not fit at 75%, so it opens at its Start node.
  - [x] 2.4 Fit the view with `minZoom: 0.75` after a workflow opens, after auto layout, and after an import. If the graph is larger, start at the Start node.
  - [x] 2.5 Add `MiniMap` from `@xyflow/react` for graphs with more than 12 nodes. This closes the open item in `builder-state-of-art-plan.md`.

- [x] 3.0 Make conditions work
  - **Acceptance criteria:** in the template "Customer Support", the message "My invoice is wrong" goes to Billing Support Agent.
  - [x] 3.1 Rule for the branch
    - **File**: `src/lib/workflow-executor.ts` (modify), `tests/lib/workflow-executor.test.ts` (create)
    - **What**: the branch whose label appears as a word in the last output wins. If no label matches, the run takes the branch with the label `else`. If there is no `else`, the run fails and names the output and the labels.
    - **Result**: when two or more labels are in the output, the one that comes first in the text wins.
    - **Why**: the executor understands only the word "true" and takes the first connection for all other text (B1). The labels are already in the templates, so stored workflows keep their data. No code from a user runs on the server.
  - [x] 3.2 Labels on connections
    - **File**: `src/components/builder/edges/gradient-edge.tsx` (modify)
    - **What**: show the label on the line. A click on it opens a small editor with the label and Delete. A new connection from a condition asks for its label.
  - [x] 3.3 Properties of the condition node: a list of its branches with their targets, in place of the free text field that nothing evaluates.
  - [x] 3.4 Stop a run that goes in a circle
    - **Status**: PR #59 (2026-12-24) fails the run at the first step that comes back, because no condition can choose yet. After task 3.1 a loop can be useful, so replace that rule with the fixed number of steps below.
    - **File**: `src/lib/workflow-executor.ts` (modify), `tests/lib/workflow-executor.test.ts` (modify)
    - **What**: fail the run after a fixed number of steps, and name the steps of the circle.
    - **Result**: the run stops when it did the same step 10 times. The limit counts the visits to a step, because a loop behind 50 steps must also work.
    - **Why**: two connected steps that point at each other never end. With steps that do no real work, the run also blocks the server for every user: a test counted 20,000 updates before a timer of 1 ms could fire. The same happens at `6b20736`.

- [x] 4.0 Show the run on the canvas
  - **Acceptance criteria:** during a run the user sees which node works now, which are done and which failed, with no need to open the log.
  - [x] 4.1 Send progress
    - **File**: `src/app/api/workflows/[id]/execute/route.ts` (modify)
    - **What**: answer with a stream, one JSON line per update. `WorkflowExecutor` already calls `onUpdate` for each step. Keep the single JSON answer for clients that do not ask for the stream.
    - **Verify**: an API test reads two or more updates before the end.
  - [x] 4.2 Node states
    - **File**: `src/components/builder/canvas-node.tsx` (modify), `src/lib/builder/run-state.ts` (create). `use-builder-execution-highlight.ts` is deleted.
    - **What**: waiting (normal), running (`--info` ring and spinner in the icon place), done (check mark), failed (`--destructive` ring and icon), not reached (60% opacity). Log the real ids of Start and End, not "start" and "end".
  - [x] 4.3 Lines: only the line into the running node moves. It stops when the run ends.
  - [x] 4.4 Docked run panel
    - **File**: `src/components/builder/run-panel.tsx` (create). It replaces `execution-monitor.tsx`.
    - **What**: at the bottom of the canvas, not over the toolbar. The result comes first, as text with a copy button. The steps come second, with node names in place of ids. A click on a step selects the node. A failed step has the reason and "Open node".
  - [x] 4.5 ⌘Enter runs the workflow. Add Run to the command palette. The input keeps the last message.

- [x] 5.0 Teach the first minute
  - **Acceptance criteria:** a new user gets from an empty canvas to a result with no help text outside the canvas.
  - [x] 5.1 Empty canvas: three choices in the center: "Start with an agent" (adds Start, Agent and End, connected), "Use a template", "Import" (`builder-canvas.tsx`).
  - [x] 5.2 Add from a node: a "+" on the output of a selected node opens the node list. The new node comes to the right and is connected.
  - [x] 5.3 Check before a run: no Start, a node with no input, an agent with no prompt, a condition with one branch. Each message has a link that selects the node (`src/lib/builder/validate-workflow.ts`, create, with a test). Only a workflow without a Start blocks the run. The other messages are warnings.
  - [x] 5.4 Agent node: add the tools field, which the data model already has. A run ignores the tools today. The run calls `calculate` only, because the other four tools give invented answers. The field shows those four with the "Simulated" tag, and the run does not call them (decision 8).
  - [x] 5.5 Remove "Add Comment, Coming soon" from the context menu.

- [x] 6.0 Canvas controls that people know
  - [x] 6.1 A drag on the empty canvas moves it. Shift and drag selects an area. Today a left drag does nothing.
  - [x] 6.2 Keyboard: Tab goes through the nodes in the order of the flow, and Escape clears the selection. Enter and the arrow keys already work, so keep them. Sprint 5 task 2.0 adds connections with the keyboard.
  - [x] 6.3 `?` shows the list of shortcuts.

- [x] 7.0 Phone
  - **Acceptance criteria:** at 390 px the user can open a workflow, look at it, run it and read the result.
  - **What**: no side panels, no edit. A line at the top says "Open on a larger screen to edit". Before this task the canvas was 0 px wide on a phone (T2). The menu of the workflow name stays, so the user can still open, create, rename and delete a workflow there.

- [ ] 8.0 ASAP agent as a node
  - **Status**: waits. No agent of the public registry answers, so there is nothing to test a call with (see [HANDOFF.md](../../HANDOFF.md)).
  - **What**: a node of the external family that calls an agent from the registry. "Add to workflow" on a registry agent creates it. This uses the link and the banner of ASAP Sprint 3 tasks 1.1 and 2.1, and does its optional task 2.2.
  - **Why**: the registry is what this product has and other builders do not. Today it is not connected to the canvas.
  - **Notes**: needs its own short spec for authentication and errors before code starts.

## Exit criteria

- [x] An e2e test builds a workflow from an empty canvas, runs it, and reads the result.
- [x] An e2e test runs "Customer Support" with two messages and gets two different branches.
- [x] `builder-canvas.tsx` stays below 800 lines, which is the rule from Hardening 0.5.
- [x] The app has images for running, done and failed states in both themes.
