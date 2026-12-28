# Builder Hardening — sprint tasks

> **Status**: Sprint 0 + 0.5 **on `main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) · current = [Sprint 1](./sprint-1-reliability.md) on **`integration/builder-reliability`**  
> **Why**: `/builder` is the product heart; audit (2026-07-26) found P0 UI/backend gaps that block a trustworthy Sprint 3 deep-link demo.  
> **Handoff / git**: [HANDOFF.md](../../HANDOFF.md) — the first Hardening train is **merged**. ASAP Sprint 3 is on `main`. ASAP Sprint 2 waits for a real agent  
> **Related SoA**: [tasks-builder-state-of-art-plan.md](../tasks-builder-state-of-art-plan.md) · [builder-state-of-art-plan.md](../../../product-specs/builder-state-of-art-plan.md)  
> **Audit note**: [open-agentic-flow-production-audit.md](../../../product-specs/open-agentic-flow-production-audit.md); MiniMap absent in code (P1).  
> **Thermo**: [re-review Sprint 0](../../code-review/thermo-nuclear-builder-hardening-sprint-0-20260727.md) → Sprint 0.5 closed F7 / F1′ / F4 prod gate.  
> **Shipped**: [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) (`integration/builder-asap-runtime` → `main`, merge `6b20736`)

| Sprint | Doc | Status |
| ------ | --- | ------ |
| 0 | [sprint-0-p0-stability.md](./sprint-0-p0-stability.md) | **Complete on main** (#39) |
| 0.5 | [sprint-0.5-canvas-decomposition.md](./sprint-0.5-canvas-decomposition.md) | **Complete on main** (#39) |
| 1 | [sprint-1-reliability.md](./sprint-1-reliability.md) | **Current** |
| P1 follow-up | Remaining thermo nits (Zod graph rows, peek-commit; `parseVersionParam` landed in #39 review) | Backlog |

## Program order

```text
main  (Hardening 0+0.5 via #39 · ASAP S1 and S3 · experience S0 to S5 · #72)
  ├─ integration/builder-reliability   Hardening Sprint 1  ← current
  └─ (later)                           ASAP Sprint 2, when a real agent exists
```
