# Sprint 0: Builder P0 Stability

> **Workstream**: [Builder Hardening](./README.md)  
> **Shipped branch**: `integration/builder-asap-runtime` → **`main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) (`6b20736`)  
> **Commit scope**: historical `fix(builder): …` on that train  
> **Status**: **Complete on main** (#39)  
> **Depends on**: `main` baseline with pnpm (#33/#35); Supabase configured for workflow CRUD  
> **Enables**: Trustworthy `/builder`; safer ASAP Sprint 3 on the **new** ASAP train  
> **Next program step**: [ASAP Sprint 2 — Playground](../asap-runtime-integration-agentic/sprint-2-playground-asap-tools.md) on `integration/asap-runtime-s2-s3` ([HANDOFF](../../HANDOFF.md))

---

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `integration-train` (completed) |
| **Branch** | `integration/builder-asap-runtime` (retired after merge) |
| **PR** | [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) **merged** → `main` |
| **Notes** | Hardening train closed. ASAP S2–S3 use a **new** branch/PR (do not reopen #39). |

---

## Reviews

| Date | Verdict | File | C.7 |
| ---- | ------- | ---- | --- |
| 2026-07-27 | Thermo-nuclear: Approve with structural follow-ups → **0.5 closed** F7/F1′/F4 | [thermo-nuclear-builder-hardening-sprint-0-20260727.md](../../code-review/thermo-nuclear-builder-hardening-sprint-0-20260727.md) | Canvas ≤800; history subscribe; VersionStore prod fail-loud |
| 2026-07-27 | Approved with caveats (T3 Fable) | [code-review-builder-hardening-sprint-0-20260727.md](../../code-review/code-review-builder-hardening-sprint-0-20260727.md) | Applied in-scope (410 history routes + historyEpoch lint); deferred P1 nits; open=none |

---

## Context (2026-07-26 audit)

| Finding | Severity | Evidence |
| ------- | -------- | -------- |
| Undo/redo broken | P0 | Client `saveState` via `getHistoryManager` in browser; API `/undo` uses **server** Map |
| Version restore no-op | P0 | `onRestoreVersion={(_version) => {}}`; `version-store` is in-memory |
| Select-all wrong | P0 | `handleSelectAll` selects only `workflow.nodes[0]` |
| Toolbar layout broken | P0 | `GlassContainer` flex on outer; children live in inner |
| Execution duration crash | P0 | `.getTime()` on ISO strings after `NextResponse.json` |
| Edge run highlight dead | P0 | `_setHighlightedEdgeIds` never called |
| Viewport / shell clash | P0 | `h-screen` under global Sidebar + mobile `pt-14` |

**Solid today:** workflow CRUD → Supabase; command palette; context menu; DnD; edges components; frames (basic); executions table (persist final run).

---

## Relevant files

| File | Role |
| ---- | ---- |
| `src/components/builder/builder-canvas.tsx` | Client history, restore, select-all, highlight, toolbar |
| `src/components/builder/builder-client.tsx` | Shell height (`BUILDER_SHELL_HEIGHT`) |
| `src/components/builder/execution-monitor.tsx` | Duration + node highlight → edges |
| `src/components/builder/version-history-panel.tsx` | Restore UI |
| `src/components/ui/glass-container.tsx` | Outer vs `innerClassName` |
| `src/lib/history-manager.ts` | Client undo stacks |
| `src/lib/execution-duration.ts` | Safe ISO date → durationMs |
| `src/lib/builder/workflow-to-reactflow.ts` | `connectionIdsTouchingNode` / running edges |
| `src/app/api/workflows/[id]/undo/route.ts` | Deprecated — 410 Gone |
| `src/app/api/workflows/[id]/redo/route.ts` | Deprecated — 410 Gone |
| `src/app/api/workflows/[id]/history/status/route.ts` | Deprecated — 410 Gone |
| `src/lib/version-store.ts` | Supabase `workflow_versions` + Map fallback |
| `src/app/api/workflows/[id]/versions/**` | Version APIs (Zod) |
| `scripts/002_create_rls_policies.sql` | UPDATE/DELETE on `workflow_versions` |
| `tests/lib/history-manager.test.ts` | Client stack |
| `tests/lib/version-store.test.ts` | Dual-store |
| `tests/lib/execution-duration.test.ts` | Duration helper |
| `tests/lib/workflow-to-reactflow.test.ts` | Edge highlight ids |
| `tests/components/builder-canvas.test.tsx` | Undo/redo/restore/select-all |

---

## Pre-flight

> Historical — sprint already shipped via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39).

1. `git checkout main && git pull` (confirm #39 present)
2. ~~Checkout / create `integration/builder-asap-runtime`~~ — retired after merge
3. `pnpm install && pnpm run check`
4. Confirm Supabase env so builder can load/create workflows
5. Manual baseline: open `/builder`, undo/restore/run (P0 path on main)

For **new** work, use `integration/asap-runtime-s2-s3` ([HANDOFF](../../HANDOFF.md)).

---

## Task 1.0: Undo / redo — single source of truth (client)

**Acceptance Criteria:**

- Undo/redo works across multiple edits in the same browser session without relying on server Maps.
- Toolbar Undo/Redo and keyboard shortcuts reflect real `canUndo` / `canRedo`.
- Server `/undo` and `/redo` either become thin wrappers that apply a client-sent snapshot **or** are removed from the UI path (prefer deprecate unused routes in PR notes; do not leave lying `canUndo` from empty server Map).

**Recommended approach (v1):**

- Keep `HistoryManager` **only in the client** (module used by `builder-canvas`).
- On undo/redo: restore workflow graph via existing PATCH/mutate APIs (or optimistic `setNodes`/`setEdges` + persist), then `mutate` SWR.
- Stop calling `POST .../undo` / `.../redo` from the canvas **or** change those routes to accept `{ workflow }` body and persist (still no server-side stack).

---

- [x] 1.1 Stop dual-Map pattern
  - **Files**: `builder-canvas.tsx`, optionally delete or mark dead `history/status` consumer
  - **Verify**: Add node → Undo restores previous graph; Redo restores again; refresh page resets stacks (acceptable for v1) **or** document if stacks are session-only.

- [x] 1.2 Align toolbar enabled state
  - **What**: `canUndo`/`canRedo` from client manager, not `/history/status` server Map.
  - **Verify**: Buttons disabled when stacks empty.

---

## Task 2.0: Version restore (minimum viable)

**Acceptance Criteria:**

- Clicking restore in Version History applies that version’s nodes/connections to the canvas and persists via API.
- If versions remain in-memory for this sprint, document serverless amnesia in PR; prefer writing to Supabase `workflow_versions` if table already exists in `scripts/`.

---

- [x] 2.1 Implement `onRestoreVersion`
  - **File**: `builder-canvas.tsx`
  - **What**: Replace no-op; load version payload; `PATCH` workflow; `mutate`; toast success/error.
  - **Verify**: Create version → edit graph → restore → graph matches version.

- [x] 2.2 (Preferred) Persist versions to Supabase
  - **Files**: `version-store.ts` or replace with `db` helper; SQL if column/table missing
  - **Fallback**: Keep Map but restore must still work within same instance; call out as non-prod.

---

## Task 3.0: Select-all + edge highlight + duration crash

**Acceptance Criteria:**

- ⌘/Ctrl+A selects **all** nodes (and optionally edges per React Flow norms).
- During/after Run, edges connected to running/completed path can animate (`highlightedEdgeIds` / `isRunning` wired).
- Execution monitor shows duration without throwing when dates are ISO strings.

---

- [x] 3.1 Fix `handleSelectAll`
  - **File**: `builder-canvas.tsx`
  - **Verify**: Multi-node workflow; all nodes selected.

- [x] 3.2 Wire `_setHighlightedEdgeIds` (rename to real setter)
  - **Files**: `builder-canvas.tsx`, `execution-monitor.tsx`
  - **What**: On node highlight / step logs, derive edge ids from connections; clear on close/complete.
  - **Verify**: Run workflow with ≥1 edge; animated edge type receives `isRunning` or highlight.

- [x] 3.3 Safe date parsing in ExecutionMonitor
  - **File**: `execution-monitor.tsx`
  - **What**: Coerce `startedAt`/`completedAt` with `new Date(...)` before `.getTime()`; guard invalid dates.
  - **Verify**: Complete a run; duration renders; no client exception.

---

## Task 4.0: Toolbar GlassContainer + canvas viewport

**Acceptance Criteria:**

- Toolbar buttons sit in one horizontal row (flex/gap on **inner** panel via `innerClassName`).
- Builder canvas fills available main area without double `h-screen` clipping under app sidebar/header.

---

- [x] 4.1 Fix GlassContainer usage
  - **File**: `builder-canvas.tsx` (~toolbar)
  - **What**: Move `flex items-center gap-3 px-3 py-2` to `innerClassName`; keep outer for border/gradient only.
  - **Verify**: Visual check desktop + narrow width (scroll ok).

- [x] 4.2 Fix height contract
  - **Files**: `builder-client.tsx`, `builder-canvas.tsx`, possibly layout interaction
  - **What**: Prefer `h-[calc(100dvh-<shell>)]` or flex-1 fill of `main`, not nested `h-screen`.
  - **Verify**: No vertical double-scroll; mobile header does not clip toolbar.

---

## Task 5.0: Tests

**Acceptance Criteria:**

- Unit or component tests for: select-all behavior; date duration helper; history manager client undo stack (if extracted).
- Existing builder tests still pass (`pnpm run test:run`).

---

- [x] 5.1 Add/adjust tests for P0 fixes
  - **Verify**: `pnpm run test:run` green; manual smoke on `/builder`.

---

## Sprint 0 Exit Criteria

- [x] Undo/redo usable in a single session without false “Nothing to undo”
- [x] Version restore applies and persists graph
- [x] Select-all, toolbar layout, duration display, edge highlight wired
- [x] Canvas viewport usable under app shell
- [x] `pnpm run build` + `pnpm run test:run` pass on tip (`pnpm run check` ✓)
- [x] Sprint marked complete; Hardening merged to `main` via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39)
- [x] PR description / commit trail lists known remaining P1 (below) — commit messages + Out of scope; review follow-ups in `da21695`

---

## Out of scope / P1 follow-up (do **not** block Sprint 0)

| Item | Notes |
| ---- | ----- |
| MiniMap | SoA task 5.1 was wrongly checked; implement in follow-up (see SoA tasks) |
| Zod on all `/api/workflows/**` | Important; separate PR |
| Execute insert-before-update race | Backend polish |
| Real MCP / approval / guardrail nodes | Still simulated |
| Agents store → Supabase | Orthogonal product track |
| Empty canvas UX, workflow switcher `?workflow=` | P1 UX |
| Clean Architect edge color pass | P1 visual |
| Frame resize / sidebar Frame entry | P1 SoA gap |
| ASAP Sprint 2–3 | After this sprint |

---

## Notes

- Historical commits lived on `integration/builder-asap-runtime` (now merged).
- Design zone: `/builder` and `src/components/builder/` — do not structurally redesign for design-system work; fix defects and wiring only.
- Language for commits: English Conventional Commits (`fix(builder): ...`).
- Shipped to `main` via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39).
