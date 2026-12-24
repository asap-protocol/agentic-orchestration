# Thermo-Nuclear Code Quality Review — Builder Hardening Sprint 0 (re-review)

> **Superseded for delivery status**: Hardening train **merged to `main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39). Historical snapshot only.

**Date:** 2026-07-27  
**Branch:** `integration/builder-asap-runtime` vs `main` (at review time)  
**Scope:** 19 files · +1361 / −215 · 8 commits  
**Prior review:** Approve with structural follow-ups (same day, before `10bf0d8`)  
**Reviewer subagent:** [thermo-nuclear](c827203d-c57e-4019-8edd-10748b6121b3)  
**Verdict:** **Approve with structural follow-ups**

---

## Executive summary

Prior F1 is **behaviorally closed** for the `!response.ok` path: `applyHistoryTransition` mutates stacks, PATCHes, rolls back via the opposite `HistoryManager` op on failure, and skips `mutateWorkflow`. Component tests cover undo/redo rollback. Stack arithmetic against `HistoryManager.undo` / `redo` semantics is **correct** — the opposite-op trick is not a silent corruption bug.

What remains is unfinished structural debt, not a train stopper under Sprint 0’s “no canvas redesign” constraint:

1. Rollback is clever rather than inevitable (`redo(snapshot)` to undo an undo).
2. Network/`fetch` throws still leave stacks advanced.
3. `handleRestoreVersion` still pollutes history before PATCH succeeds.
4. `builder-canvas.tsx` grew **1111 → 1205** (+94). ASAP S2/S3 must not keep dumping into this file.
5. `VersionStore` dual-backend fan-out and silent memory fallback when Supabase env is missing are still live risks.

---

## F1 rollback correctness (explicit verification)

`HistoryManager` semantics:

- `undo(current)` → push `current` onto `redoStack`, pop `undoStack` → return previous
- `redo(current)` → push `current` onto `undoStack`, pop `redoStack` → return next

Failed undo path (`applyHistoryTransition("undo")`):

1. `snapshot = undo(workflow)` → stacks: previous popped; `workflow` on redo
2. PATCH fails → `redo(snapshot)` → pushes `snapshot` back onto undo, pops `workflow` from redo
3. Result: stacks restored; canvas unchanged (no `mutate`)

Failed redo path is symmetric via `undo(snapshot)`. Nested stacks (`redoStack` already non-empty before undo) also restore. **No residual stack-corruption bug for `response.ok === false`.**

Tests: `tests/components/builder-canvas.test.tsx` — “rolls back undo/redo stacks and skips SWR mutate when PATCH fails”.

---

## Findings (priority order)

### 1. Structural code-quality regressions

#### F1′ — Atomicity incomplete: throw path + restore inconsistency
**Class:** **Should-Fix before ASAP S2 piles more canvas history UX** — high conviction  
**Where:** `builder-canvas.tsx` `applyHistoryTransition`, `handleRestoreVersion`

What `10bf0d8` fixed: `!response.ok` no longer leaves stacks advanced and no longer calls `mutateWorkflow`.

What remains:

| Path | Stacks / history | Canvas SWR |
|------|------------------|------------|
| Undo/redo + `!response.ok` | Rolled back ✓ | Not mutated ✓ |
| Undo/redo + `fetch` throws | **Still advanced** ✗ | Not mutated |
| Restore + `!response.ok` | **`saveToHistory()` already ran** ✗ | Not mutated ✓ |

`safeFetch` returns failed responses but does **not** catch network failures. An uncaught throw skips the rollback `switch`. Same PR introduced restore with the old save-first pattern while undo was specially hardened — inconsistent control flow on one feature surface.

**Judo (prefer over more opposite-op cleverness):** peek-then-commit on `HistoryManager`:

```ts
// illustrative — prefer this model over reverse-ops
const snapshot = historyManager.peekUndo()
if (!snapshot) return
const res = await patch(snapshot)
if (!res.ok) return
historyManager.commitUndo(currentWorkflow)
mutateWorkflow(id)
```

That deletes the rollback branch class entirely. Until then: `try/catch` around PATCH + restore should only `saveToHistory` after `response.ok` (or roll back the saved entry).

---

#### F2 — `historyEpoch >= 0` still a fake reactive dependency
**Class:** **Should-Fix (follow-up)** — unchanged from prior review  
**Where:** `builder-canvas.tsx` ~171–179

```ts
const [historyEpoch, setHistoryEpoch] = useState(0)
const syncHistoryFlags = useCallback((_workflowKey: string) => {
  setHistoryEpoch((epoch) => epoch + 1)
}, [])
const canUndo = historyEpoch >= 0 && workflowId ? getHistoryManager(workflowId).canUndo() : false
```

`historyEpoch >= 0` is always true. `_workflowKey` is unused. This is an external-Map side channel forced through React via a dead predicate.

**Judo:** `useSyncExternalStore` (or `HistoryManager.subscribe` / `getSnapshot`) so flags are a real subscription. Deletes `historyEpoch`, `syncHistoryFlags`, and the fake predicate.

---

### 2. Missed opportunities for dramatic simplification / code-judo

#### F3 — Prior copy-paste undo/redo — **Resolved**
`applyHistoryTransition` + thin `handleUndo` / `handleRedo` wrappers address prior F3. Good.

Residual: the rollback `switch` mirroring the forward `switch` is still dual branching. Peek-commit (F1′) deletes both.

---

#### F4 — `VersionStore`: five identical dual-backend branches — **Still open**
**Class:** **Should-Fix before ASAP S3 marketplace/versions load**  
**Where:** `src/lib/version-store.ts`

Every public method: `const supabase = await getSupabaseServerClient(); if (!supabase) return *InMemory`. Comment claims “non-prod only”; code does **not** gate on `NODE_ENV`. Missing `NEXT_PUBLIC_SUPABASE_URL` / anon key in any deployed environment → silent process-local `Map` → versions vanish across instances/cold starts.

**Judo:**

1. Resolve backend once: `createMemoryBackend()` | `createSupabaseBackend(client)`.
2. In production (or whenever persistence is required), **fail loud** if Supabase client is null — do not silently degrade.
3. Keep memory backend for tests / explicit local-dev only.

---

#### F5 — Version param parsing still duplicated
**Class:** **Nit → elevate to follow-up hygiene**  
**Where:** `versions/[version]/route.ts` (×3), `versions/compare/route.ts`

Same `Number.parseInt` + `Number.isNaN` block. Extract `parseVersionParam(raw: string): number | NextResponse` (or Zod coerce). Cheap; do it when next touching those routes.

---

### 3. Spaghetti / branching complexity

#### F6 — Highlight / select-all / shell height — **Positive**
`connectionIdsTouchingNode`, `handleSelectAll`, `BUILDER_SHELL_HEIGHT`, `durationMs` / `toValidDate` are small, correctly layered helpers. No spaghetti growth there.

#### F7 — Canvas still a handler landfill; train made it worse
**Class:** **Must-address before ASAP S2/S3 land more builder surface**  
**Where:** `builder-canvas.tsx` (1205 lines)

Sprint 0 added history transition, restore, select-all, highlight wiring, shell fill — all into one already-overgrown client component. Keyboard shortcuts, clipboard, frames, versions, execution monitor, and React Flow live in one closure.

**Mandatory extract (exit criterion for next builder work on this train):**

| Hook / module | Owns |
|---------------|------|
| `useBuilderHistory` | epoch/subscription, `applyHistoryTransition`, save/restore history flags |
| `useBuilderGraphMutations` | node/edge/frame PATCH/POST/DELETE + `saveToHistory` discipline |
| `useBuilderClipboard` | copy/paste/duplicate |
| `useBuilderExecutionHighlight` | node/edge highlight + monitor close |
| Toolbar / shell layout | stay presentational |

Target: canvas shell < ~600–800 lines. Do this **before** ASAP playground tools and marketplace UI hang more props/handlers on the same component.

---

### 4. Boundaries / abstraction / type contracts

#### F8 — `mapVersionRow` silently empties corrupt graphs — **Still open**
**Class:** **Should-Fix (follow-up)**  
**Where:** `version-store.ts` `mapVersionRow`

```ts
nodes: Array.isArray(row.nodes) ? row.nodes : [],
connections: Array.isArray(row.connections) ? row.connections : [],
```

Corrupt JSON → empty graph on restore → silent data loss. Validate with a shared Zod workflow-graph schema at the store boundary; 500/422 on bad rows.

#### F9 — Casts `data as WorkflowVersionRow` — **Nit** (pair with F8)

#### F10 — `tag` column stores `JSON.stringify(tags)` in text — **Nit**
Works with `parseTags` fallback for plain strings. Prefer `jsonb` when schema work is opened; not a Sprint 0 blocker.

#### F11 — 410 Gone routes still auth-gate — **Positive**
`undo` / `redo` / `history/status` → 410 after `withWorkspace`. Optional shared `gone()` helper is a nit.

#### F12 — Version create TOCTOU — **Nit**
`UNIQUE(workflow_id, version)` exists in `001_create_schema.sql`. Concurrent `createVersion` can race on `nextVersionNumber`; insert throws. Acceptable; optional retry-on-unique-violation later.

#### F13 — Opposite-op rollback is magical
**Class:** **Should-Fix via F1′ judo (not a separate bug)**  
Using `redo(snapshot)` to reverse `undo` is correct but requires the reader to simulate stack machine semantics. Prefer an explicit API (`revertLastTransition` / peek-commit) so the next engineer does not “optimize” it into a real bug.

---

### 5. File-size and decomposition (1k-line rule)

| Metric | Value |
|--------|--------|
| `builder-canvas.tsx` on `main` | **1111** (already > 1k) |
| After Sprint 0 (incl. F1 follow-up) | **1205** |
| Net growth this train | **+94** |

**Ruling:** Not a presumptive merge blocker (did not cross below→above 1k *in this PR*; redesign out of Sprint 0 scope).  
**Ruling for train continuity:** **Mandatory decomposition before ASAP S2/S3** — further growth on this file is a structural regression relative to the approval bar’s “unjustified file-size explosion” and “obvious missed decomposition” clauses.

---

### 6–7. Modularity / legibility

Positive extracts that should stay the pattern:

- `src/lib/execution-duration.ts` + tests
- `connectionIdsTouchingNode` + tests
- Client `HistoryManager` SoT + 410 server routes
- RLS UPDATE/DELETE on `workflow_versions` (needed for tag/delete)
- Tests for history rollback, restore PATCH, select-all

Weaknesses that hurt the next reader:

- Dual history models in one file (`saveToHistory` before mutate vs `applyHistoryTransition` after mutate)
- External singleton Map + React epoch counter
- VersionStore comment/contract mismatch on memory fallback

---

## Prior findings status

| ID | Prior class | Status after `10bf0d8` |
|----|-------------|-------------------------|
| F1 | Should-Fix | **Mostly done** for `!ok`; residual throw + restore (F1′) |
| F2 | Should-Fix | **Open** |
| F3 | Should-Fix | **Done** (`applyHistoryTransition`) |
| F4 | Should-Fix | **Open** (+ prod fail-loud gap) |
| F5 | Nit | **Open** |
| F7 | Should-Fix | **Worsened** (1111→1205) — escalate to must-before-S2/S3 |
| F8–F11 | Follow-up / nit | **Open** as before |

---

## MUST fix before next phases vs can defer

### MUST before ASAP Sprint 2/3 on this train

1. **Canvas decomposition (F7)** — extract history / graph mutations / clipboard / execution-highlight hooks. Exit criterion: `builder-canvas.tsx` materially under 1k (aim ≤800). Do not land playground ASAP tools or marketplace builder UI into the monolith first.
2. **Prod VersionStore fail-loud (part of F4)** — no silent in-memory versions when Supabase env is absent in production (or any persistence-required deploy). ASAP marketplace/version UX will lie otherwise.
3. **Close F1′ holes if more history UX ships in S2** — `try/catch` rollback (or peek-commit) + restore gated like undo. If S2 does not touch history, can slip one sprint — but do not add more save-first history callers.

### Can defer (track; not merge blockers for Sprint 0)

| Item | Notes |
|------|--------|
| F2 `useSyncExternalStore` | UX correctness OK; debt is clarity |
| F4 full backend strategy split | After fail-loud gate |
| F5 `parseVersionParam` | Opportunistic |
| F8 Zod graph at store boundary | Before heavy restore/compare UI |
| F10 jsonb tags | Schema pass |
| F11 shared `gone()` | Cosmetic |
| Peek-commit HistoryManager API | Preferred long-term; opposite-op OK short-term if F1′ throw path fixed |

---

## Approval bar assessment

| Bar criterion | Met? |
|---------------|------|
| No clear structural regression that blocks the sprint train | **Yes** (F1 critical hole closed for `!ok`) |
| No obvious missed dramatic simplification with a visible path | **Partial** — peek-commit / backend strategy / canvas split still visible; waived for Sprint 0 scope, **not** waived for ASAP pile-on |
| No unjustified file-size explosion (below→above 1k) | **Waived** (already over; +94 still debt) |
| No obvious spaghetti-growth from special-case branching | **Mostly yes** — highlight/duration clean; history epoch still hacky |
| No hacky/magical abstraction that hardens misunderstanding | **Borderline** — opposite-op rollback is magical but correct + tested |
| No clear architecture-boundary leak / silent persistence fallback | **No** — memory fallback without prod gate fails this clause for *next* phases |
| Obvious decomposition that would materially improve maintainability | **Deferred with teeth** — mandatory before S2/S3 |

**Verdict: Approve with structural follow-ups** (Sprint 0).

Sprint 0 P0 stability may merge/continue on the integration train. **Follow-up status (Sprint 0.5, same day):** canvas decomposed to **760 lines**; `useSyncExternalStore` history flags; restore save-after-ok + undo throw rollback; VersionStore **fail-loud in production**. Remaining nits (`parseVersionParam`, Zod graph rows, peek-commit API, full backend strategy split) stay deferred — see [sprint-0.5](../tasks/builder-hardening/sprint-0.5-canvas-decomposition.md).
