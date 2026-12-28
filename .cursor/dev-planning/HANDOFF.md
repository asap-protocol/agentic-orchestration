# Handoff — continue development here

> **Updated**: 2026-12-27  
> **Repo**: [asap-protocol/agentic-orchestration](https://github.com/asap-protocol/agentic-orchestration)  
> **Local remote**: `origin` → `https://github.com/asap-protocol/agentic-orchestration.git`  
> **Note**: `.cursor/` is in git and the repository is public. Do not write a secret here, or a security hole that is still open.  
> **Experience overhaul**: Sprints 0 to 5 are on `main` (#55 to #58, #62 to #71). Task 8.0 of [Sprint 3](./tasks/experience-overhaul/sprint-3-builder.md) (an ASAP agent as a node) waits for a spec.  
> **Current sprint**: [Builder Hardening Sprint 1](./tasks/builder-hardening/sprint-1-reliability.md), the reliability of the builder.

---

## Git strategy (authoritative)

**Train 1 (Hardening 0 + 0.5) shipped.** Merged to `main` via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) (`6b20736`).

**The order changed on 2026-12-24.** ASAP Sprint 3 went to `main` first, alone. ASAP Sprint 2 (the Playground) waits until a real agent exists to test it: all 120 agents of the public registry are examples at `example.com`, and none of them answers.

| Role | Branch | Rule |
| ---- | ------ | ---- |
| Stable | `main` | Includes Hardening 0 + 0.5 (#39), ASAP Sprint 1 (#31) and 3 (#60, #61), experience Sprints 0 to 5 |
| Current (stacked) | `integration/builder-reliability` | [Builder Hardening Sprint 1](./tasks/builder-hardening/sprint-1-reliability.md) |

### Rules

1. Cut each new branch **from updated `main`**.
2. Use **atomic commits** (Conventional Commits).
3. Ask the user before a push, a PR or a merge.
4. Rebase the branch, or merge `main` into it, if `main` moves; avoid force-pushing `main`.
5. After merge to `main`, delete the integration branch (or cut a new one for the next train).

### Exit criteria of ASAP Sprint 3

- [x] Deep link from the registry to the builder, and the correlation id of a run
- [x] `pnpm run check`, the build and the browser tests pass on the branch
- [x] [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61) on `main`, with CI green
- [ ] Smoke test after the deploy: `/registry` → **Open in builder** → the banner in `/builder`

---

## Where we left off

ASAP Sprint 3 is on `main`, in [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61). [Sprint 3 of the experience overhaul](./tasks/experience-overhaul/sprint-3-builder.md) is on `main` too, in [#62](https://github.com/asap-protocol/agentic-orchestration/pull/62) to [#64](https://github.com/asap-protocol/agentic-orchestration/pull/64). [Sprint 4](./tasks/experience-overhaul/sprint-4-pages.md) is on `main` in [#65](https://github.com/asap-protocol/agentic-orchestration/pull/65) (navigation), [#66](https://github.com/asap-protocol/agentic-orchestration/pull/66) (runs, Home, agents) and [#67](https://github.com/asap-protocol/agentic-orchestration/pull/67) (the other pages). [Sprint 5](./tasks/experience-overhaul/sprint-5-motion-access-speed.md) is on `main` in [#68](https://github.com/asap-protocol/agentic-orchestration/pull/68) (weight), [#69](https://github.com/asap-protocol/agentic-orchestration/pull/69) (names and focus), [#70](https://github.com/asap-protocol/agentic-orchestration/pull/70) (canvas) and [#71](https://github.com/asap-protocol/agentic-orchestration/pull/71) (touch and docs).

The current sprint is [Builder Hardening Sprint 1](./tasks/builder-hardening/sprint-1-reliability.md). Its first PR, [#72](https://github.com/asap-protocol/agentic-orchestration/pull/72), is on `main`. The other PRs are stacked: each one starts from the one before it. Merge them in order, with merge commits.

```text
main  (Hardening 0+0.5 via #39 · ASAP S1 via #31 · experience S0 to S2 via #55 to #58 · #59 · ASAP S3 via #60 and #61 · experience S3 to S5 via #62 to #71 · #72)
  ├─ integration/builder-reliability   Builder Hardening Sprint 1  ← current
  └─ (later)                           ASAP Sprint 2, when a real agent exists
```

### Recently on `main` (baseline — do not re-implement)

| PR | Scope |
| -- | ----- |
| [#72](https://github.com/asap-protocol/agentic-orchestration/pull/72) | Input of the connection test on the setup page |
| [#68](https://github.com/asap-protocol/agentic-orchestration/pull/68)–[#71](https://github.com/asap-protocol/agentic-orchestration/pull/71) | Experience Sprint 5: weight, names and focus, canvas with the keyboard, touch |
| [#65](https://github.com/asap-protocol/agentic-orchestration/pull/65)–[#67](https://github.com/asap-protocol/agentic-orchestration/pull/67) | Experience Sprint 4: navigation, runs, Home, agents and the other pages |
| [#62](https://github.com/asap-protocol/agentic-orchestration/pull/62)–[#64](https://github.com/asap-protocol/agentic-orchestration/pull/64) | Experience Sprint 3: one builder bar, conditions, live runs on the canvas |
| [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61) | Registry → **Open in Builder**, and the banner of the agent |
| [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) | `correlation_id` on a run |
| [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) | Builder Hardening 0 + 0.5 (client undo SoT, versions, canvas hooks, review follow-ups) |
| [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) | Registry cache/revocation + org URLs |
| [#32](https://github.com/asap-protocol/agentic-orchestration/pull/32)–[#35](https://github.com/asap-protocol/agentic-orchestration/pull/35) | Stub auth, pnpm, CI |

Use **`pnpm`** (`pnpm install`, `pnpm run check`).

---

## Doc map (cross-references)

| Topic | Spec / PRD | Roadmap / tasks |
| ----- | ---------- | --------------- |
| **Active branches** | — | This handoff § Git strategy |
| **Builder Hardening** | [builder-state-of-art-plan.md](../product-specs/builder-state-of-art-plan.md) · [audit](../product-specs/open-agentic-flow-production-audit.md) | [tasks/builder-hardening/](./tasks/builder-hardening/) — Sprint 0 + 0.5 **on main** (#39), Sprint 1 is the current one |
| ASAP runtime | [prd-asap-runtime-integration-agentic.md](../product-specs/prd-asap-runtime-integration-agentic.md) | [roadmap](../product-specs/roadmap/asap-runtime-integration-agentic.md) · [sprints](./tasks/asap-runtime-integration-agentic/). Sprint 3 first, Sprint 2 postponed |
| Cross-platform UI/SSO (on main) | [prd-cross-platform-integration-agentic.md](../product-specs/prd-cross-platform-integration-agentic.md) | [roadmap](../product-specs/roadmap/cross-platform-integration-agentic.md) |
| ASAP app companion | [prd-cross-platform-integration-asap.md](../product-specs/prd-cross-platform-integration-asap.md) | DRAFT |
| Design system (on main) | [design-system-agent-builder.md](../product-specs/design-system-agent-builder.md) | [revamp](./tasks/design-system-revamp/tasks-design-system-revamp-roadmap.md) |
| Builder SoA checklist | — | [tasks-builder-state-of-art-plan.md](./tasks/tasks-builder-state-of-art-plan.md) |

---

## Program status (2026-12-27)

### Delivered on `main` (baseline)

| Workstream | Evidence (PRs) | What’s in the product |
| ---------- | -------------- | --------------------- |
| Cross-platform (Builder) | [#4](https://github.com/asap-protocol/agentic-orchestration/pull/4), [#5](https://github.com/asap-protocol/agentic-orchestration/pull/5) | Registry (`/registry` since experience Sprint 4), ASAP sidebar, `?from=asap` |
| Builder SoA (partial) | [#2](https://github.com/asap-protocol/agentic-orchestration/pull/2) | Palette, context menu, DnD, edges, frames. The mini map came with experience Sprint 3 |
| Design System S1–S5 | [#7](https://github.com/asap-protocol/agentic-orchestration/pull/7)–[#11](https://github.com/asap-protocol/agentic-orchestration/pull/11), [#15](https://github.com/asap-protocol/agentic-orchestration/pull/15) | Glass/Bento, CSP/proxy, OAuth improvements |
| Supabase persistence pass | [#13](https://github.com/asap-protocol/agentic-orchestration/pull/13) | Workflow CRUD / executions toward Supabase |
| ASAP Runtime Sprint 1 | [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) | Registry TTL + revoked `no-store` |
| Auth E2E + pnpm CI | [#32](https://github.com/asap-protocol/agentic-orchestration/pull/32)–[#35](https://github.com/asap-protocol/agentic-orchestration/pull/35) | Stub auth, pnpm |
| Builder Hardening 0 + 0.5 | [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) | Client HistoryManager SoT; versions + prod fail-loud; canvas hooks; review follow-ups |

### Sprints of the ASAP work

| Package | Status | Task plan |
| ------- | ------ | --------- |
| Builder Hardening Sprint 0 | **On main** (#39) | [sprint-0-p0-stability.md](./tasks/builder-hardening/sprint-0-p0-stability.md) |
| Builder Hardening Sprint 0.5 | **On main** (#39) | [sprint-0.5-canvas-decomposition.md](./tasks/builder-hardening/sprint-0.5-canvas-decomposition.md) |
| Builder Hardening Sprint 1 | **Current** | [sprint-1-reliability.md](./tasks/builder-hardening/sprint-1-reliability.md) |
| ASAP Runtime Sprint 2 | Postponed until a real agent exists | [sprint-2-playground-asap-tools.md](./tasks/asap-runtime-integration-agentic/sprint-2-playground-asap-tools.md) |
| ASAP Runtime Sprint 3 | **On main**: [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61) | [sprint-3-marketplace-builder-and-observability.md](./tasks/asap-runtime-integration-agentic/sprint-3-marketplace-builder-and-observability.md) |

---

## Org transfer notes

- GitHub owner: **`asap-protocol`**
- Sibling: `https://github.com/asap-protocol/asap-protocol`
- Default raw registry: `https://raw.githubusercontent.com/asap-protocol/asap-protocol/main/registry.json`
- Lite registry (optional): `https://asap-protocol.github.io/registry/registry.json`
