# Sprint 0.5: Canvas decomposition + thermo follow-ups

> **Workstream**: [Builder Hardening](./README.md)  
> **Shipped branch**: `integration/builder-asap-runtime` → **`main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39)  
> **Commit scope**: historical `refactor(builder): …` / `fix(builder): …`  
> **Status**: **Complete on main** (#39)  
> **Depends on**: Sprint 0 (same train)  
> **Enables**: ASAP Sprint 2/3 without growing `builder-canvas.tsx` further  
> **Trigger**: [Thermo-nuclear re-review](../../code-review/thermo-nuclear-builder-hardening-sprint-0-20260727.md) MUST-before-S2 items  
> **Next**: [ASAP Sprint 2 — Playground](../asap-runtime-integration-agentic/sprint-2-playground-asap-tools.md) on `integration/asap-runtime-s2-s3`

---

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `integration-train` (completed) |
| **Branch** | `integration/builder-asap-runtime` (retired after merge) |
| **PR** | [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) **merged** → `main` |
| **Notes** | Behavior-preserving extract + atomicity / VersionStore gates from thermo F1′ / F4 / F7 |

---

## Goals

1. Split `builder-canvas.tsx` into focused hooks (history, graph mutations, clipboard, execution highlight).
2. Exit criterion: `builder-canvas.tsx` **≤ 800 lines** (materially under 1k).
3. Close residual history atomicity (throw path + restore save-after-ok).
4. VersionStore: **fail loud in production** when Supabase client is null (keep memory for tests/dev).

---

## Relevant files

| File | Role |
| ---- | ---- |
| `src/components/builder/builder-canvas.tsx` | Shell: React Flow + toolbar + wire hooks (~760 lines) |
| `src/components/builder/hooks/use-builder-history.ts` | History flags + undo/redo + restore |
| `src/components/builder/hooks/use-builder-graph-mutations.ts` | Node/edge/frame/layout PATCH/POST/DELETE |
| `src/components/builder/hooks/use-builder-clipboard.ts` | Copy / paste / duplicate |
| `src/components/builder/hooks/use-builder-execution-highlight.ts` | Node/edge highlight + monitor toggle |
| `src/lib/history-manager.ts` | `subscribe` / revision for `useSyncExternalStore` |
| `src/lib/version-store.ts` | Prod fail-loud vs memory fallback |
| `tests/components/builder-canvas.test.tsx` | Existing P0 + rollback coverage |
| `tests/lib/version-store.test.ts` | Memory path + prod throw |
| `tests/lib/history-manager.test.ts` | Subscribe notifications |

---

## Tasks

- [x] 1.0 Extract `useBuilderHistory`
  - **Acceptance:** `canUndo`/`canRedo` via `useSyncExternalStore`; undo/redo rollback on `!ok` **and** on fetch throw; restore only pushes history **after** successful PATCH.
  - [x] 1.1 HistoryManager subscribe/revision
  - [x] 1.2 Move `applyHistoryTransition`, `saveToHistory`, restore into hook
  - [x] 1.3 Verify: existing canvas undo/redo/restore tests green

- [x] 2.0 Extract `useBuilderExecutionHighlight`

- [x] 3.0 Extract `useBuilderClipboard` + `useBuilderGraphMutations`

- [x] 4.0 VersionStore production fail-loud
  - [x] 4.1 Prod gate test

- [x] 5.0 Wire + exit gate
  - `builder-canvas.tsx` = **760** lines (≤800)
  - Tests green; HANDOFF → ASAP S2 next

---

## Exit criteria

- [x] `builder-canvas.tsx` ≤ 800 lines
- [x] Thermo F7 / F1′ / F4 (prod gate) addressed; shipped on `main` via #39
- [x] `pnpm run test:run` green
- [x] HANDOFF + builder-hardening README updated (0.5 on main → ASAP S2 on new train)

---

## Out of scope

| Item | Notes |
| ---- | ----- |
| Peek-commit HistoryManager API | Opposite-op + try/catch shipped |
| Full VersionStore backend strategy split | Fail-loud gate only |
| Zod graph rows | Opportunistic later (`parseVersionParam` landed in #39 review) |
| ASAP Sprint 2 playground tools | **After** this sprint — new train |
| Visual / design-system redesign | Forbidden |

---

## Notes

- Historical commits: English Conventional Commits on `integration/builder-asap-runtime` (merged #39).
- Prefer `refactor(builder): …` for extracts; `fix(builder): …` for atomicity / fail-loud.
- Shipped with Hardening train — do not reopen #39 for ASAP S2.
