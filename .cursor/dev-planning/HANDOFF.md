# Handoff — continue development here

> **Updated**: 2026-12-23  
> **Repo**: [asap-protocol/agentic-orchestration](https://github.com/asap-protocol/agentic-orchestration)  
> **Local remote**: `origin` → `https://github.com/asap-protocol/agentic-orchestration.git`  
> **Note**: `.cursor/` is in git and the repository is public. Do not write a secret here, or a security hole that is still open.  
> **Experience overhaul**: Sprints 0 to 2 are on `main` (#55 to #58). [Sprint 3](./tasks/experience-overhaul/sprint-3-builder.md) waits for the ASAP train below. Its branch is `integration/builder-experience`.

---

## Git strategy (authoritative)

**Train 1 (Hardening 0 + 0.5) shipped.** Merged to `main` via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) (`6b20736`).

**Do not merge ASAP Sprint 2 and Sprint 3 into `main` one-by-one.** Cut a **new** integration train from current `main`.

| Role | Branch | Rule |
| ---- | ------ | ---- |
| Stable | `main` | Includes Hardening 0 + 0.5 (#39) + ASAP Sprint 1 (#31) |
| Active work | `integration/asap-runtime-s2-s3` | ASAP Sprint 2 + Sprint 3 land here as commits |
| Train PR | **One** PR `integration/asap-runtime-s2-s3` → `main` | Open as **draft** when S2 starts; S3 updates the **same** PR — never open a separate PR to `main` per sprint |
| Merge | Same PR | Merge only when Integration → main exit criteria pass |
| Retired | `integration/builder-asap-runtime` | Merged via #39 — delete remote branch when convenient |

### Rules

1. Cut the new integration branch **from updated `main`** (after #39).
2. Implement **ASAP 2 → ASAP 3** as **atomic commits on `integration/asap-runtime-s2-s3`** (Conventional Commits). Optional short-lived `wip/*` only if they merge **back into** that integration branch (never into `main`).
3. **Open / keep a draft PR** `integration/asap-runtime-s2-s3` → `main` for CI / preview **as ASAP Sprint 2 starts**. Later sprint commits **push to the same head** — **do not** open Sprint 2 or Sprint 3 PRs targeting `main`.
4. Rebase or merge `main` into integration if `main` moves; avoid force-pushing `main`.
5. After merge to `main`, delete the integration branch (or cut a new one for the next train).

### Bootstrap (next train — run once)

```bash
git checkout main && git pull
git checkout -b integration/asap-runtime-s2-s3
git push -u origin HEAD
gh pr create --draft --base main --head integration/asap-runtime-s2-s3 \
  --title "integration: ASAP runtime Sprint 2–3 (train)" \
  --body "Draft train PR. ASAP S2–3 on this branch. Hardening 0+0.5 already on main via #39. Do not merge until HANDOFF exit criteria."
```

Creates/pushes the integration branch and opens the **single** draft PR used for S2/S3.

### Integration → main exit criteria (ASAP S2–S3 train)

- [x] Sprint 0 exit criteria (builder P0) — **on `main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39)
- [x] Sprint 0.5 exit criteria (canvas ≤800 + VersionStore prod fail-loud + history F1′) — **on `main`** via #39
- [ ] Sprint 2 exit criteria (Playground ASAP)
- [ ] Sprint 3 exit criteria (deep link + correlation)
- [ ] Draft PR `integration/asap-runtime-s2-s3` → `main` open (create at S2 start)
- [ ] `pnpm run check` (or build + test:run) green on integration tip
- [ ] Manual smoke: `/builder` undo/restore/run · `/playground` ASAP off-by-default · `/marketplace` → Builder `?asapAgent=`
- [ ] No known P0 regressions; P1 backlog explicitly deferred OK

---

## Where we left off

Active workstream: **ASAP Sprint 2 → ASAP Sprint 3** on **`integration/asap-runtime-s2-s3`** (cut from `main` after #39).

Reason: ASAP Sprint 3 deep-links into `/builder`; Hardening 0 + 0.5 already trust the builder on `main`. Ship S2 + S3 as one tested train via **one new PR to `main`**.

Cross-platform discovery/SSO, Design System revamp, ASAP Runtime **Sprint 1**, and **Builder Hardening 0 + 0.5** are already on **`main`**.

### Development sequence

```text
main  (Hardening 0+0.5 via #39 · ASAP S1 via #31 · …)
  └─ integration/asap-runtime-s2-s3   ← cut from main
        ├─ 2    ASAP Playground tools            ← START HERE (next)
        └─ 3    Registry → Builder + correlation_id
               ↓ QA on integration
               ↓ ONE draft/ship PR → main
∥  P1 builder polish — prefer same ASAP train if small; else next train
```

### PR policy for upcoming sprints (read this)

| Do | Do not |
| -- | ------ |
| Commit & push on `integration/asap-runtime-s2-s3` | Open `feat/*` → `main` for Sprint 2 or 3 |
| Open **one** draft PR head=`integration/asap-runtime-s2-s3` base=`main` | Reuse closed [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) or open a second PR to `main` “for Sprint 2 only” |
| Let S2/S3 commits refresh that PR | Merge the train PR before exit criteria |
| Optional `wip/*` → merge into integration only | Merge `wip/*` into `main` |

### Recently on `main` (baseline — do not re-implement)

| PR | Scope |
| -- | ----- |
| [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) | Builder Hardening 0 + 0.5 (client undo SoT, versions, canvas hooks, review follow-ups) |
| [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) | Registry cache/revocation + org URLs |
| [#32](https://github.com/asap-protocol/agentic-orchestration/pull/32)–[#35](https://github.com/asap-protocol/agentic-orchestration/pull/35) | Stub auth, pnpm, CI |

Use **`pnpm`** (`pnpm install`, `pnpm run check`).

---

## Resume checklist (next session)

1. `git checkout main && git pull` (confirm #39 present).
2. Cut/push `integration/asap-runtime-s2-s3` if missing (see Bootstrap).
3. Open draft train PR if missing: `gh pr create --draft --base main --head integration/asap-runtime-s2-s3`.
4. Start **ASAP Sprint 2**: [sprint-2-playground-asap-tools.md](./tasks/asap-runtime-integration-agentic/sprint-2-playground-asap-tools.md)
5. Commit & push on integration; **same draft PR** updates automatically.
6. After S2+S3: run Integration → main exit criteria → mark PR ready → merge.
7. Optional other chat: [TEMP-test-coverage-prs-triage.md](./TEMP-test-coverage-prs-triage.md) (against `main` / keep off this train unless needed).

---

## Doc map (cross-references)

| Topic | Spec / PRD | Roadmap / tasks |
| ----- | ---------- | --------------- |
| **Integration train (active)** | — | This handoff § Git strategy + PR policy (`integration/asap-runtime-s2-s3`) |
| **Builder Hardening** | [builder-state-of-art-plan.md](../product-specs/builder-state-of-art-plan.md) · [audit](../product-specs/open-agentic-flow-production-audit.md) | [tasks/builder-hardening/](./tasks/builder-hardening/) — Sprint 0 + 0.5 **on main** (#39) |
| ASAP runtime | [prd-asap-runtime-integration-agentic.md](../product-specs/prd-asap-runtime-integration-agentic.md) | [roadmap](../product-specs/roadmap/asap-runtime-integration-agentic.md) · [sprints](./tasks/asap-runtime-integration-agentic/) — **next: Sprint 2** |
| Cross-platform UI/SSO (on main) | [prd-cross-platform-integration-agentic.md](../product-specs/prd-cross-platform-integration-agentic.md) | [roadmap](../product-specs/roadmap/cross-platform-integration-agentic.md) |
| ASAP app companion | [prd-cross-platform-integration-asap.md](../product-specs/prd-cross-platform-integration-asap.md) | DRAFT |
| Design system (on main) | [design-system-agent-builder.md](../product-specs/design-system-agent-builder.md) | [revamp](./tasks/design-system-revamp/tasks-design-system-revamp-roadmap.md) |
| Builder SoA checklist | — | [tasks-builder-state-of-art-plan.md](./tasks/tasks-builder-state-of-art-plan.md) (MiniMap unchecked) |

---

## Program status (2026-07-27)

### Delivered on `main` (baseline)

| Workstream | Evidence (PRs) | What’s in the product |
| ---------- | -------------- | --------------------- |
| Cross-platform (Builder) | [#4](https://github.com/asap-protocol/agentic-orchestration/pull/4), [#5](https://github.com/asap-protocol/agentic-orchestration/pull/5) | Registry `/marketplace`, ASAP sidebar, `?from=asap` |
| Builder SoA (partial) | [#2](https://github.com/asap-protocol/agentic-orchestration/pull/2) | Palette, context menu, DnD, edges, frames — not MiniMap |
| Design System S1–S5 | [#7](https://github.com/asap-protocol/agentic-orchestration/pull/7)–[#11](https://github.com/asap-protocol/agentic-orchestration/pull/11), [#15](https://github.com/asap-protocol/agentic-orchestration/pull/15) | Glass/Bento, CSP/proxy, OAuth improvements |
| Supabase persistence pass | [#13](https://github.com/asap-protocol/agentic-orchestration/pull/13) | Workflow CRUD / executions toward Supabase |
| ASAP Runtime Sprint 1 | [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) | Registry TTL + revoked `no-store` |
| Auth E2E + pnpm CI | [#32](https://github.com/asap-protocol/agentic-orchestration/pull/32)–[#35](https://github.com/asap-protocol/agentic-orchestration/pull/35) | Stub auth, pnpm |
| Builder Hardening 0 + 0.5 | [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) | Client HistoryManager SoT; versions + prod fail-loud; canvas hooks; review follow-ups |

### Building on `integration/asap-runtime-s2-s3` (cut from main after #39)

| Package | Status | Task plan |
| ------- | ------ | --------- |
| Builder Hardening Sprint 0 | **On main** (#39) | [sprint-0-p0-stability.md](./tasks/builder-hardening/sprint-0-p0-stability.md) |
| Builder Hardening Sprint 0.5 | **On main** (#39) | [sprint-0.5-canvas-decomposition.md](./tasks/builder-hardening/sprint-0.5-canvas-decomposition.md) |
| ASAP Runtime Sprint 2 | **Next** — start here; commits refresh new train PR | [sprint-2-playground-asap-tools.md](./tasks/asap-runtime-integration-agentic/sprint-2-playground-asap-tools.md) |
| ASAP Runtime Sprint 3 | Queued on same branch / same PR | [sprint-3-marketplace-builder-and-observability.md](./tasks/asap-runtime-integration-agentic/sprint-3-marketplace-builder-and-observability.md) |
| Ship train | **One PR** → `main` after QA | Draft PR head = `integration/asap-runtime-s2-s3` |
| Builder P1 / test-coverage drafts | Backlog / other chat | [TEMP triage](./TEMP-test-coverage-prs-triage.md) |

---

## Org transfer notes

- GitHub owner: **`asap-protocol`**
- Sibling: `https://github.com/asap-protocol/asap-protocol`
- Default raw registry: `https://raw.githubusercontent.com/asap-protocol/asap-protocol/main/registry.json`
- Lite registry (optional): `https://asap-protocol.github.io/registry/registry.json`
