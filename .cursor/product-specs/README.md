# Product specs — index

> **Last Updated**: 2026-12-24  
> **Handoff (start here)**: [../dev-planning/HANDOFF.md](../dev-planning/HANDOFF.md)

## ASAP work (2026-12-24)

**Shipped:** Builder Hardening 0 + 0.5 → `main` via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39).

**Active:** ASAP Sprint 3, in review in [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61). ASAP Sprint 2 waits for a real agent.

```text
0 / 0.5  Builder Hardening     ✓ on main (#39)
1        ASAP Registry cache   ✓ on main (#31)
3        Registry → Builder + correlation_id   in review (#60, #61)
2        ASAP Playground tools                 postponed until a real agent exists
```

| Spec | Status | Links |
| ---- | ------ | ----- |
| [builder-state-of-art-plan.md](./builder-state-of-art-plan.md) | Hardening 0 + 0.5 **on main** (#39); P1 / MiniMap backlog | [Sprint 0](../dev-planning/tasks/builder-hardening/) · [SoA tasks](../dev-planning/tasks/tasks-builder-state-of-art-plan.md) |
| [prd-asap-runtime-integration-agentic.md](./prd-asap-runtime-integration-agentic.md) | **Active** — S1 + Hardening on main; S3 in review; S2 postponed | [Roadmap](./roadmap/asap-runtime-integration-agentic.md) · [Sprints](../dev-planning/tasks/asap-runtime-integration-agentic/) |
| [prd-cross-platform-integration-agentic.md](./prd-cross-platform-integration-agentic.md) | Shipped (Builder) | [Roadmap](./roadmap/cross-platform-integration-agentic.md) · [STEP0 OAuth](../dev-planning/tasks/cross-platform-integration-agentic/STEP0-oauth-unification-guide.md) |
| [prd-cross-platform-integration-asap.md](./prd-cross-platform-integration-asap.md) | DRAFT (ASAP app) | Companion to Builder cross-platform PRD |
| [design-system-agent-builder.md](./design-system-agent-builder.md) | Shipped | [Revamp roadmap](../dev-planning/tasks/design-system-revamp/tasks-design-system-revamp-roadmap.md) · PR #15 |
| [frontend-clean-architect-rollout.md](./frontend-clean-architect-rollout.md) | Concluído | Related to design system |
| [open-agentic-flow-production-audit.md](./open-agentic-flow-production-audit.md) | Audit | Persistence / production readiness — P0 remediation shipped via Hardening #39 |

## Roadmaps

- [asap-runtime-integration-agentic.md](./roadmap/asap-runtime-integration-agentic.md) — ASAP sprints (Hardening on main; Sprint 3 before Sprint 2)
- [cross-platform-integration-agentic.md](./roadmap/cross-platform-integration-agentic.md) — shipped
