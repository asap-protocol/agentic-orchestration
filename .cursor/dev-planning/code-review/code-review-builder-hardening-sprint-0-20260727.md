## Code review — builder-hardening-sprint-0

> **Superseded for delivery status**: Hardening 0 + 0.5 **merged to `main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) (`6b20736`). This file remains a historical review snapshot.

**PRD:** `.cursor/product-specs/builder-state-of-art-plan.md` (+ audit P0)
**Tasks:** `.cursor/dev-planning/tasks/builder-hardening/sprint-0-p0-stability.md`
**Review file:** `.cursor/dev-planning/code-review/code-review-builder-hardening-sprint-0-20260727.md`
**Delivery:** integration-train — branch `integration/builder-asap-runtime` → merged #39
**Tier:** T3
**Reviewer:** `claude-fable-5-thinking-high`
**Scorecard:** prod_loc≈662 test_loc≈721 docs_loc=0 effective_loc≈842 files≈16 domains=builder|api-routes|lib|tests risk=high reason=T3 critical persistence (version dual-store / restore)
**Diff:** ~16 shipping paths (undo/redo client SoT, version restore+Supabase, select-all, edge highlight, duration, toolbar, height, tests)
**Base / C.7:** Grok 4.5 High (`cursor-grok-4.5-high`)

**Verdict:** Approved with caveats

### Blockers
- none

### Caveats
- Dead server history routes `/undo`, `/redo`, `/history/status` left in place — deprecate or delete (`in-scope`)
- Lint warning `react-hooks/set-state-in-effect` at `builder-canvas.tsx` (~setCanUndo in effect) (`in-scope`)
- Undo/redo pop stack before PATCH confirms (`defer:P1 error-handling`)
- `createVersion` read-max-then-insert race → 500 on UNIQUE (`defer:P1 retry-on-conflict`)
- Tags as JSON-in-TEXT column (`nice-to-have`)
- `builder-canvas.tsx` ~1196 lines (`defer:P1 extract hooks`)
- Arbitrary `h-[calc(100dvh-3.5rem)]` (`nice-to-have`)

### Phase 1 — Automated gates
- pnpm run check: pass (1 eslint warning, 0 errors; 216 tests; design-system OK) — re-verified by reviewer
- pnpm run test:e2e: N/A (not required by DoD)

### Phase 2 — Stack
- RSC / Zod / auth / tests: ok (Zod on version API bodies; no secrets)
- Thermo-lite:
  - TL-1: version-store helpers clean; canvas size pre-existing debt → defer
  - TL-2: dual-store uniform branching — ok
  - TL-3: layers ok
  - TL-4: reuse PATCH + extracted duration helper — ok

### Phase 3 — FR
| FR | File | Test | Status |
|----|------|------|--------|
| Undo/redo client SoT | builder-canvas + history-manager | history-manager + canvas tests | ok |
| Version restore + persist | handleRestoreVersion + version-store + APIs | version-store + canvas restore | ok |
| Select-all / edge highlight / duration | canvas + execution-duration + workflow-to-reactflow | unit + canvas tests | ok |
| Toolbar / height | GlassContainer innerClassName + BUILDER_SHELL_HEIGHT | visual (ok per DoD) | ok |
| Tests + gates | tests/** | check 216 | ok |

### Phase 4 — Tasks
- Sub-tasks [x]: yes (orchestrator marking)
- Relevant Files: updating with C.7
- Delivery: integration-train present in sprint header / HANDOFF

### Phase 5 — Retro
- Next on same branch: ASAP Sprint 2 — Playground tools
- Known P1 listed in sprint Out of scope

### Verified
- Security standards: ok
- No secrets in diff: ok
- Dual-store / restore integrity: ok (Supabase-first + RLS; Map fallback documented non-prod)

---

## C.7 / Phase 6 resolution (Grok 4.5)

| Item | Class | Action |
|------|-------|--------|
| Dead `/undo` `/redo` `/history/status` | Must-fix / Should-fix (`in-scope`) | Applied — deprecate routes (410 + comment); UI already disconnected |
| set-state-in-effect lint | Should-fix (`in-scope`) | Applied |
| Undo pop before PATCH | Defer | `defer:P1 error-handling` |
| createVersion race | Defer | `defer:P1 retry-on-conflict` |
| tags JSON-in-TEXT | Decline/ defer nice-to-have | leave; schema change out of Sprint 0 |
| canvas file size | Defer | `defer:P1 extract hooks` (sprint forbids redesign) |
| calc height token | Decline nice-to-have | keep documented shell offset |

**Applied:**
- Dead history routes → 410 Gone + deprecation comments (`undo`/`redo`/`history/status`)
- Canvas `canUndo`/`canRedo` derived via `historyEpoch` (no setState-in-effect)

**Deferred:** undo-before-PATCH confirm; createVersion UNIQUE race; canvas extract hooks

**Declined / nice-to-have left:** tags jsonb column; calc height token rename

**Open remaining:** none

**Gate after C.7:** `pnpm run check` ✓ (0 eslint errors; 216 tests)

**Re-review:** skipped (trivial — deprecation + lint); note “feedback addressed; no re-review (trivial)”
