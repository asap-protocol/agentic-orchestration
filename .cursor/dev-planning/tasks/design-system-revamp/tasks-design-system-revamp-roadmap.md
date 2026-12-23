# Design System Revamp — Agent Builder (v1.1.0)

## Goal

Align the Agent Builder's visual identity with the ASAP Protocol's **"Clean Architect"** design system. Create a consistent cross-platform experience with glassmorphism, Bento grids, WebGL auth flows, hero animations, and strict anti-boilerplate standards.

> **Source of Truth**: [Agent Builder Design System](../../../product-specs/design-system-agent-builder.md)  
> **Status**: **Shipped** (2026-07-19) — merged via [#15](https://github.com/asap-protocol/agentic-orchestration/pull/15) (`feat/design-system-and-tooling-updates`)  
> **Handoff / next workstream**: [HANDOFF.md](../../HANDOFF.md) → ASAP Runtime Integration  
> **Related**: [frontend-clean-architect-rollout.md](../../../product-specs/frontend-clean-architect-rollout.md) (concluído)

## Execution Strategy

5 sequential sprints, each representing a single atomic Pull Request. Sprint order is strict — each builds on the previous.

## Sprints

1. **[Sprint S1: Foundation & Dependencies](./sprint-S1-foundation-dependencies.md)** — done
2. **[Sprint S2: Premium UI Components](./sprint-S2-premium-ui-components.md)** — done
3. **[Sprint S3: Page-Level Redesign](./sprint-S3-page-level-redesign.md)** — done
4. **[Sprint S4: Auth Flow (WebGL)](./sprint-S4-auth-webgl.md)** — done
5. **[Sprint S5: Polish & Anti-Boilerplate QA](./sprint-S5-polish-anti-boilerplate.md)** — done

## Technical Rules

- **Protected zone**: `/builder` page and `src/components/builder/` are **untouchable** — optimized canvas interactions must not be modified.
- **Anti-boilerplate**: Strict monochromatic discipline (Zinc/Indigo only). No generic pill-shapes or heavy neon glows.
- **Testing**: After #33, prefer `pnpm run check` + Playwright; until then `npm run build && npx playwright test && npx vitest run`.
