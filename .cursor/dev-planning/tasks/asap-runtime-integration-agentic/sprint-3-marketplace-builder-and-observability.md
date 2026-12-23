# Sprint 3: Registry → Builder + Execution Correlation

> **Roadmap**: [ASAP Runtime Integration](../../../product-specs/roadmap/asap-runtime-integration-agentic.md) · **PRD**: [prd-asap-runtime-integration-agentic](../../../product-specs/prd-asap-runtime-integration-agentic.md)  
> **Handoff**: [HANDOFF.md](../../HANDOFF.md)  
> **Integration branch**: `integration/asap-runtime-s2-s3`  
> **Commit scope**: `feat(integration): …` / `feat(builder): …` on integration  
> **Status**: Queued — after Sprint 2 on the **same branch / same train PR**  
> **Depends on**: Sprint 1 + Hardening 0/0.5 on `main`; Sprint 2 on integration  
> **Enables**: Cross-app handoff UX; operator traceability; **last package** before merging the ASAP train PR  
> **Previous**: [Sprint 2](./sprint-2-playground-asap-tools.md)  
> **Ship**: After exit criteria → HANDOFF checklist → **merge the existing** `integration/asap-runtime-s2-s3` → `main` PR (do not open a new one)

---

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `integration-train` |
| **Branch** | `integration/asap-runtime-s2-s3` |
| **PR** | Same draft/ship PR as Sprint 2 (head=integration → base=`main`) |
| **Notes** | No Sprint-3-only PR to `main`. Merge train PR only after QA. |

---

## Why Hardening 0 first

Sprint 3 lands users on `/builder?asapAgent=…`. Hardening 0 P0 fixes (undo, restore, toolbar, execution monitor, viewport) are **on `main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) — required before Task 2 (Builder banner) demos.

---

## Relevant Files

| File | Purpose |
| ---- | ------- |
| `src/components/registry/registry-agent-detail.tsx` (or equivalent detail dialog) | Add **Open in Builder** CTA |
| `src/app/builder/page.tsx` | Read `searchParams.asapAgent`; show context UI |
| `src/app/api/workflows/[id]/execute/route.ts` | Parse optional `correlation_id` from JSON body |
| `src/lib/workflow-types.ts` (or execution types) | Extend execution model |
| `src/lib/execution-store.ts` | Persist correlation (column or `steps` JSON) |
| `scripts/001_create_schema.sql` or Supabase migration | If adding DB column `correlation_id` |
| `prd-asap-runtime-integration-agentic.md` | Update §8 query matrix if params change |

---

## Pre-flight Checklist

1. Hardening 0/0.5 on `main` (#39) + Sprint 2 complete on `integration/asap-runtime-s2-s3` (or Sprint 2 demos deferred with note).
2. `git checkout integration/asap-runtime-s2-s3 && git pull`
3. `pnpm install` / `pnpm run build`.
4. Confirm Builder loads for logged-in user with deep link. See [HANDOFF.md](../../HANDOFF.md).

**Do not** merge to `main` via a new sprint PR — push to integration and merge the **train PR** only when HANDOFF exit criteria pass.

---

## Task 1.0: Registry UI — “Open in Builder”

**Acceptance Criteria:**

- On agent detail (dialog or page section), primary or secondary button **Open in Builder**.
- Navigates to: `/builder?asapAgent=${encodeURIComponent(agent.id)}` where `agent.id` is the registry URN.
- Opens in same tab (consistent with cross-platform nav).

---

- [ ] 1.1 Add CTA component
  - **File**: Registry detail component under `src/components/registry/`
  - **What**: Link or `useRouter().push` with query string.
  - **Why**: PRD US-3 / FR-6.
  - **Verify**: Manual: from `/marketplace`, open agent → click → URL contains `asapAgent`.

---

## Task 2.0: Builder — consume `asapAgent` query

**Acceptance Criteria:**

- When `asapAgent` present and non-empty:
  - Parse and validate **basic** shape (non-empty string, max length e.g. 512).
  - Show dismissible **banner** or inline alert: agent name if resolvable (optional server call to match URN) else raw URN.
- No blocking modal that traps sidebar navigation (see production audit §2.3 — avoid regressions).

---

- [ ] 2.1 Read `searchParams` in `src/app/builder/page.tsx`
  - **Pattern**: App Router: page component receives `searchParams` prop (Next.js 15+).
  - **Why**: Phase 1 metadata-only handoff.
  - **Verify**: E2E or manual with sample URN.

---

- [ ] 2.2 (Optional Phase 2) Seed canvas
  - **Out of Sprint 3 unless trivial**: document follow-up issue if adding a default “ASAP Agent” node.

---

## Task 3.0: Execute API — accept `correlation_id`

**Acceptance Criteria:**

- JSON body accepts optional `correlation_id: string` (max 128 chars recommended).
- Passed into execution creation layer.
- Invalid type/length → **400**.

---

- [ ] 3.1 Extend execute route Zod/body parser
  - **File**: `src/app/api/workflows/[id]/execute/route.ts`
  - **Verify**: Unit or integration test; else vitest on parser only.

---

## Task 4.0: Execution store — persist correlation

**Acceptance Criteria:**

- **Preferred:** new nullable column `correlation_id` on `workflow_executions` + migration script.
- **Fallback (v1):** store under `steps` JSON blob with typed key `correlationId` if schema changes are blocked — document tradeoff in PR.

---

- [ ] 4.1 Update `WorkflowExecution` type
  - **File**: `src/lib/workflow-types.ts` (or equivalent)
  - **What**: `correlationId?: string`

---

- [ ] 4.2 Update `ExecutionStore.addExecution` / `mapRow`
  - **File**: `src/lib/execution-store.ts`
  - **What**: Map to/from DB column or `steps`.

---

- [ ] 4.3 SQL migration
  - **File**: extend `scripts/001_create_schema.sql` **or** add `scripts/00x_add_correlation_id.sql` + README note

---

## Task 5.0: Documentation sync

**Acceptance Criteria:**

- PRD §8 (query matrix) lists `asapAgent`.
- Cross-platform PRD unchanged except optional one-line cross-link if desired.

---

- [ ] 5.1 PRD tweak
  - **File**: `.cursor/product-specs/prd-asap-runtime-integration-agentic.md`
  - **What**: Confirm param name matches implementation.

---

## Sprint 3 Exit Criteria

- [ ] Deep link works: Registry → Builder with visible context
- [ ] Execute accepts `correlation_id` and persists when DB available
- [ ] `pnpm run build` passes on **integration** tip
- [ ] Tests updated for new fields where applicable
- [ ] Full train QA + draft PR `integration/asap-runtime-s2-s3` → `main` ready to merge (HANDOFF exit criteria)

---

## Notes

- Correlation id should be **opaque** (UUID v4 from client or server); never log PII.
- If Supabase is down, execute path may already error; correlation persistence follows same rules as execution store (see production audit).
- Prefer fixing execute insert-before-update race in a dedicated follow-up if correlation demos flake (see Hardening P1 backlog).
