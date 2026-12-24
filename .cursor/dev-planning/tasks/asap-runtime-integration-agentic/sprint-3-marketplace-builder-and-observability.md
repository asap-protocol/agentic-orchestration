# Sprint 3: Registry → Builder + Execution Correlation

> **Roadmap**: [ASAP Runtime Integration](../../../product-specs/roadmap/asap-runtime-integration-agentic.md) · **PRD**: [prd-asap-runtime-integration-agentic](../../../product-specs/prd-asap-runtime-integration-agentic.md)  
> **Handoff**: [HANDOFF.md](../../HANDOFF.md)  
> **Branches**: `feat/workflow-correlation-id` (tasks 3 and 4) and `feat/open-in-builder` (tasks 1 and 2)  
> **Commit scope**: `feat(workflow): …`, `feat(builder): …`, `feat(registry): …`  
> **Status**: **In review** since 2026-12-24, in [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61)  
> **Depends on**: Sprint 1 + Hardening 0/0.5 on `main`  
> **Enables**: Cross-app handoff UX; operator traceability; [Sprint 3 of the experience overhaul](../experience-overhaul/sprint-3-builder.md)  
> **Order**: The user put this sprint before [Sprint 2](./sprint-2-playground-asap-tools.md), which waits for a real agent

---

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | Two independent PRs to `main`: [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61) |

---

## Why Hardening 0 first

Sprint 3 lands users on `/builder?asapAgent=…`. Hardening 0 P0 fixes (undo, restore, toolbar, execution monitor, viewport) are **on `main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) — required before Task 2 (Builder banner) demos.

---

## Relevant Files

| File | Purpose |
| ---- | ------- |
| `src/components/registry/registry-agent-detail.tsx` (or equivalent detail dialog) | Add **Open in Builder** CTA |
| `src/app/builder/page.tsx` | Read `searchParams.asapAgent`; show context UI |
| `src/components/builder/asap-agent-banner.tsx` | The banner |
| `src/lib/registry-schema.ts` | `agentUrnSchema`: the format of an agent id |
| `e2e/builder-asap-agent.spec.ts` | Browser test of the link and the banner |
| `src/app/api/workflows/[id]/execute/route.ts` | Parse optional `correlation_id` from JSON body |
| `src/lib/workflow-types.ts` (or execution types) | Extend execution model |
| `src/lib/execution-store.ts` | Persist correlation (column or `steps` JSON) |
| `prd-asap-runtime-integration-agentic.md` | Update §8 query matrix if params change |

---

## Pre-flight Checklist

1. Hardening 0/0.5 on `main` (#39).
2. Cut a branch from the updated `main`.
3. `pnpm install` / `pnpm run build`.
4. Confirm Builder loads for logged-in user with deep link. See [HANDOFF.md](../../HANDOFF.md).

---

## Task 1.0: Registry UI — “Open in Builder”

**Acceptance Criteria:**

- On agent detail (dialog or page section), primary or secondary button **Open in Builder**.
- Navigates to: `/builder?asapAgent=${encodeURIComponent(agent.id)}` where `agent.id` is the registry URN.
- Opens in same tab (consistent with cross-platform nav).

---

- [x] 1.1 Add CTA component
  - **File**: Registry detail component under `src/components/registry/`
  - **What**: Link or `useRouter().push` with query string.
  - **Why**: PRD US-3 / FR-6.
  - **Verify**: Manual: from `/marketplace`, open agent → click → URL contains `asapAgent`.

---

## Task 2.0: Builder — consume `asapAgent` query

**Acceptance Criteria:**

- When `asapAgent` present and non-empty:
  - Parse and validate the shape. The value must match the agent id format of the ASAP protocol, with 256 characters at most. A different value shows no banner, so a link cannot put its own text on the page.
  - Show dismissible **banner**: the agent name, if the registry has it, and the URN. The canvas does not wait for the registry.
  - The builder opens the latest workflow with a redirect. The redirect keeps `asapAgent`. A change of workflow in the menu drops it.
- No blocking modal that traps sidebar navigation (see production audit §2.3 — avoid regressions).

---

- [x] 2.1 Read `searchParams` in `src/app/builder/page.tsx`
  - **Pattern**: App Router: page component receives `searchParams` prop (Next.js 15+).
  - **Why**: Phase 1 metadata-only handoff.
  - **Verify**: E2E or manual with sample URN.

---

- [ ] 2.2 (Optional Phase 2) Seed canvas
  - **Out of this sprint.** It is task 8.0 of [Sprint 3 of the experience overhaul](../experience-overhaul/sprint-3-builder.md).

---

## Task 3.0: Execute API — accept `correlation_id`

**Acceptance Criteria:**

- JSON body accepts optional `correlation_id: string` (max 128 chars recommended).
- Passed into execution creation layer.
- Invalid type/length → **400**.

---

- [x] 3.1 Extend execute route Zod/body parser
  - **File**: `src/app/api/workflows/[id]/execute/route.ts`
  - **Verify**: Unit or integration test; else vitest on parser only.

---

## Task 4.0: Execution store — persist correlation

**Acceptance Criteria:**

- **Decision of the user (2026-12-24):** store under the `steps` JSON with the key `correlationId`. No schema change.
- **Limit:** the database cannot search for a run by this id with an index. If that need comes, add a column.

---

- [x] 4.1 Update `WorkflowExecution` type
  - **File**: `src/lib/workflow-types.ts` (or equivalent)
  - **What**: `correlationId?: string`

---

- [x] 4.2 Update `ExecutionStore.addExecution` / `mapRow`
  - **File**: `src/lib/execution-store.ts`
  - **What**: Map to/from `steps`.

---

- [x] 4.3 SQL migration: not necessary, because of the decision above

---

## Task 5.0: Documentation sync

**Acceptance Criteria:**

- PRD §8 (query matrix) lists `asapAgent`.
- Cross-platform PRD unchanged except optional one-line cross-link if desired.

---

- [x] 5.1 PRD tweak
  - **File**: `.cursor/product-specs/prd-asap-runtime-integration-agentic.md`
  - **What**: Confirm param name matches implementation.

---

## Sprint 3 Exit Criteria

- [x] Deep link works: Registry → Builder with visible context
- [x] Execute accepts `correlation_id` and persists when DB available
- [x] `pnpm run build` passes on the branch
- [x] Tests updated for new fields where applicable
- [ ] Both PRs on `main`, with CI green (HANDOFF exit criteria)

---

## Notes

- Correlation id should be **opaque** (UUID v4 from client or server); never log PII.
- If Supabase is down, execute path may already error; correlation persistence follows same rules as execution store (see production audit).
- Prefer fixing execute insert-before-update race in a dedicated follow-up if correlation demos flake (see Hardening P1 backlog).
