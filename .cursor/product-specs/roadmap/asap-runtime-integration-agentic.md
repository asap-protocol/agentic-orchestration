# ASAP Runtime Integration — Agent Builder — Roadmap

> **Source PRD**: [prd-asap-runtime-integration-agentic.md](../prd-asap-runtime-integration-agentic.md)  
> **Sprint docs**: [.cursor/dev-planning/tasks/asap-runtime-integration-agentic/](../../dev-planning/tasks/asap-runtime-integration-agentic/)  
> **Generated**: 2026-05-10  
> **Last Updated**: 2026-07-27  
> **Handoff**: [HANDOFF.md](../../dev-planning/HANDOFF.md)  
> **Related**: [cross-platform-integration-agentic.md](./cross-platform-integration-agentic.md) (Registry UI + SSO — **on main**)  
> **Integration branch**: `integration/asap-runtime-s2-s3` — ASAP 2 + ASAP 3; **one new PR to `main`** (Hardening 0+0.5 already on `main` via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39))  
> **Repo**: [asap-protocol/agentic-orchestration](https://github.com/asap-protocol/agentic-orchestration)

---

## Execution status (2026-07-27)

| Sprint / package | Status | Tracking |
| ---------------- | ------ | -------- |
| **Hardening train** | **Merged** | [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) → `main` (`6b20736`) |
| **ASAP S2–S3 train** | **Active (next)** | Branch `integration/asap-runtime-s2-s3` · **one draft PR** → `main` (S3 updates same PR) |
| **Builder Hardening 0** | **On main** | [sprint-0-p0-stability.md](../../dev-planning/tasks/builder-hardening/sprint-0-p0-stability.md) |
| **Builder Hardening 0.5** | **On main** | [sprint-0.5-canvas-decomposition.md](../../dev-planning/tasks/builder-hardening/sprint-0.5-canvas-decomposition.md) |
| **ASAP 1** | **On main** | PR [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) |
| **ASAP 2** | **Start here** (new train) | [sprint-2-playground-asap-tools.md](../../dev-planning/tasks/asap-runtime-integration-agentic/sprint-2-playground-asap-tools.md) |
| **ASAP 3** | Queued on same branch / same PR | After ASAP 2; last package before merge |

Auth hydration [#32](https://github.com/asap-protocol/agentic-orchestration/pull/32) and pnpm [#33](https://github.com/asap-protocol/agentic-orchestration/pull/33)/[#35](https://github.com/asap-protocol/agentic-orchestration/pull/35) are on `main`. Use **pnpm**.

---

## Program sequence

```mermaid
flowchart LR
  mainBaseline[main_Hardening_plus_ASAP_S1]
  integ[integration_asap_runtime_s2_s3]
  sprint2[ASAP_Sprint2]
  sprint3[ASAP_Sprint3]
  qa[QA_then_merge_train_PR]
  mainBaseline --> integ
  integ --> sprint2
  sprint2 --> sprint3
  sprint3 --> qa
  qa --> mainBaseline
```

- Hardening 0 + 0.5 already on **`main`** (#39). Do **not** reopen that train.
- **All new work** for ASAP S2–S3 commits to `integration/asap-runtime-s2-s3`.
- **Do not** merge Sprint 2 / Sprint 3 to `main` separately.
- **Open one draft PR** integration → `main` for CI/preview; Sprint 3 **updates that PR**; merge only after HANDOFF exit criteria.

---

## Sprint Overview

| Sprint | Where | Scope | Commit message prefix |
| ------ | ----- | ----- | --------------------- |
| **0** (Builder) | **main** (done #39) | Undo/redo; restore; select-all; toolbar; duration; edge highlight; viewport | `fix(builder):` |
| **0.5** (Builder) | **main** (done #39) | Canvas hooks ≤800; VersionStore prod fail-loud | `refactor(builder):` / `fix(builder):` |
| **1** | **main** (done) | Revocation `no-store`; registry TTL; org URLs | — shipped #31 |
| **2** | integration | `@asap-protocol/client`; Zod chat; ASAP mode; Playground UI; token API | `feat(playground):` |
| **3** | integration | Marketplace CTA; `asapAgent` banner; `correlation_id` | `feat(integration):` |
| **Ship** | PR → main | ASAP S2+S3 after HANDOFF exit criteria | title e.g. `feat: ASAP playground and deep links` |

---

## Sprint Files

0. [Builder Hardening Sprint 0](../../dev-planning/tasks/builder-hardening/sprint-0-p0-stability.md) — shipped #39
0.5. [Canvas decomposition](../../dev-planning/tasks/builder-hardening/sprint-0.5-canvas-decomposition.md) — shipped #39
1. [Sprint 1: Registry contract + cache](../../dev-planning/tasks/asap-runtime-integration-agentic/sprint-1-registry-contract-and-cache.md) — shipped
2. [Sprint 2: Playground ASAP tools](../../dev-planning/tasks/asap-runtime-integration-agentic/sprint-2-playground-asap-tools.md)
3. [Sprint 3: Marketplace → Builder + observability](../../dev-planning/tasks/asap-runtime-integration-agentic/sprint-3-marketplace-builder-and-observability.md)

---

## File Inventory (implementation — for tracking)

### Builder Hardening 0 / 0.5 (shipped #39)

| File | Change |
| ---- | ------ |
| `src/components/builder/builder-canvas.tsx` | Shell + hooks wire |
| `src/components/builder/hooks/*` | History / mutations / clipboard / highlight |
| `src/components/builder/execution-monitor.tsx` | Safe dates; path highlight; `response.ok` |
| `src/lib/history-manager.ts` + undo/redo routes | Client SoT; server routes 410 |
| `src/lib/version-store.ts` / versions API | Supabase + prod fail-loud + write results |
| `builder-client.tsx` | Viewport height under app shell |

### ASAP Sprint 1 (shipped)

| File | Change |
| ---- | ------ |
| `src/lib/registry.ts` | Cache policy registry vs revoked |
| `src/lib/registry-schema.ts` | Revoked entry shape |
| `.env.example` | Registry cache seconds; URL comments |

### ASAP Sprint 2

| File | Change |
| ---- | ------ |
| `package.json` / `pnpm-lock.yaml` | `@asap-protocol/client` |
| `src/app/api/playground/chat/route.ts` | ASAP branch + tools |
| Token route | Option A JWT proxy |
| Playground UI | Mode toggle, agent picker (`/playground` if missing) |

### ASAP Sprint 3

| File | Change |
| ---- | ------ |
| Registry detail | CTA Open in Builder |
| `src/app/builder/page.tsx` | `asapAgent` banner |
| Execute + execution-store | `correlation_id` |

---

## Success Criteria (program level)

- ASAP S2–S3 land on `integration/asap-runtime-s2-s3`; **`main` only after** HANDOFF integration exit criteria.
- `/builder` P0 path already on `main` (#39): undo, restore, toolbar, run monitor, viewport usable.
- Revocation behavior reviewed against [raw-fetch.md](https://github.com/asap-protocol/asap-protocol/blob/main/docs/raw-fetch.md) (already on main via Sprint 1).
- At least one **documented** ASAP agent completes a tool call through Playground (on integration / preview).
- Deep link Registry → Builder with non-blocking context.
- No regression on `/marketplace` load time beyond agreed NFR.
