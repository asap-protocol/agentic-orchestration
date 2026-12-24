# Sprint 1: Registry Contract + Revocation Cache

> **Roadmap**: [ASAP Runtime Integration](../../../product-specs/roadmap/asap-runtime-integration-agentic.md) · **PRD**: [prd-asap-runtime-integration-agentic](../../../product-specs/prd-asap-runtime-integration-agentic.md)  
> **Handoff**: [HANDOFF.md](../../HANDOFF.md)  
> **Branch**: `feat/asap-runtime-sprint-1-registry-contract-cache`  
> **PR**: [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) — `feat(registry): ASAP raw-fetch cache/revocation + org URLs`  
> **Status**: **Shipped** — merged [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) (2026-07-19)  
> **Depends on**: Nothing  
> **Enables**: Sprint 2 (stable registry contract); Sprint 3 (trusted agent URNs)  
> **Next program step**: Hardening 0 + **0.5** **on main** ([#39](https://github.com/asap-protocol/agentic-orchestration/pull/39)). Continue ASAP Sprint 2 → 3 on **`integration/asap-runtime-s2-s3`**; open **one new draft PR** integration → `main` (no per-sprint PRs; do not reuse #39). See [HANDOFF](../../HANDOFF.md).
> **Also merged after this PR**: [#32](https://github.com/asap-protocol/agentic-orchestration/pull/32) auth hydration · [#33](https://github.com/asap-protocol/agentic-orchestration/pull/33)/[#35](https://github.com/asap-protocol/agentic-orchestration/pull/35) pnpm · [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) builder hardening

---

## Relevant Files

| File | Purpose |
| ---- | ------- |
| `.cursor/dev-planning/tasks/asap-runtime-integration-agentic/sprint-1-registry-contract-and-cache.md` | Sprint 1 task tracker (this file) |
| `src/lib/registry.ts` | `fetchRegistryAgents()` — split cache policy: registry vs revoked |
| `src/lib/registry-schema.ts` | Zod: revoked entry keys (`urn` canonical per ASAP doc, backward compat) |
| `.env.example` | Document lite registry vs raw GitHub; optional `NEXT_PUBLIC_REGISTRY_CACHE_SECONDS` |
| `tests/lib/registry.test.ts` | Mock `fetch`; assert `cache` / `next.revalidate` behavior |
| `tests/lib/registry-schema.test.ts` | Fixtures for revoked payloads |

---

## Session setup (completed)

Work already done before / during implementation:

- [x] Development branch checked out: `feat/asap-runtime-sprint-1-registry-contract-cache`
- [x] Sprint 1 task list file in place and linked to roadmap / PRD (see header)
- [x] Atomic commits pushed; PR [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) opened against `main`
- [x] Default registry/revoked URLs retargeted to `asap-protocol/asap-protocol` (org transfer)

---

## Pre-flight Checklist

Before starting implementation: clean branch (above), install deps, build, unit tests.

After #33 merges: prefer `pnpm install` / `pnpm run check`. Until then on #31 tip: `npm` lock still present relative to `main` base of the stack.

---

## Task 1.0: Revocation fetch — no time-based revalidation

**Trigger:** Sprint kickoff.  
**Enables:** PRD FR-1 (revocation freshness).  
**Depends on:** Nothing.

**Acceptance Criteria:**

- The HTTP fetch for **`NEXT_PUBLIC_REVOKED_URL`** does **not** use `next: { revalidate: 60 }`.
- Use `cache: 'no-store'` (or equivalent documented in a code comment + PRD) for the revoked list fetch inside `fetchRegistryAgents()`.
- Registry fetch may keep short TTL (`revalidate: 60`) or use env-driven seconds if Task 2.0 is implemented.

---

- [x] 1.1 Update revoked fetch options in `fetchRegistryAgents`
  - **File**: `src/lib/registry.ts`
  - **What**: Replace `next: { revalidate: 60 }` on the revoked `fetch` with `cache: 'no-store'` (and remove conflicting cache keys if any).
  - **Why**: ASAP [raw-fetch.md](https://github.com/asap-protocol/asap-protocol/blob/main/docs/raw-fetch.md) — revocation must not be cached like the registry; Builder evaluates both in one flow.
  - **Pattern**: Keep `AbortSignal.timeout(FETCH_TIMEOUT_MS)`.
  - **Verify**: Unit test mocks `fetch` and inspects second argument/options for revoked URL (see Task 1.2).

  **Integration**: Consumed by `src/app/marketplace/page.tsx` (and any server path calling `fetchRegistryAgents()`).

---

- [x] 1.2 Add unit test: revoked fetch options
  - **File**: `tests/lib/registry.test.ts` (modify)
  - **What**: When mocking `fetch`, assert that the call whose URL matches `REVOKED_URL` receives options without `next.revalidate` and includes `cache: 'no-store'`.
  - **Why**: Prevents regression to ISR on revocation.
  - **Verify**: `npx vitest run tests/lib/registry.test.ts` passes.

---

## Task 2.0: Registry fetch — optional env TTL

**Trigger:** Task 1.0 merged or in same PR.  
**Enables:** Ops tuning without code deploy (optional).  
**Depends on:** Task 1.0 (same function, avoid merge conflicts).

**Acceptance Criteria:**

- `.env.example` documents optional `NEXT_PUBLIC_REGISTRY_CACHE_SECONDS` **or** team explicitly defers with comment "fixed 60s in code" — pick one and align PRD §4 FR-3.
- If env is implemented: parse as integer with safe default (e.g. 60); clamp to a reasonable max (e.g. 3600).

---

- [x] 2.1 (Optional) Env-driven `revalidate` for registry only
  - **File**: `src/lib/registry.ts`, `.env.example`
  - **What**: Read `NEXT_PUBLIC_REGISTRY_CACHE_SECONDS`; pass to `next: { revalidate: n }` for registry fetch only.
  - **Why**: Aligns with ADR-style configurability; production may want 60–300s.
  - **Verify**: Test with env unset (default) and env set to `120`.

---

## Task 3.0: Revoked entry schema parity

**Trigger:** After Task 1.0.  
**Enables:** Correct filtering when ASAP publishes `urn` in revoked entries.  
**Depends on:** Task 1.0.

**Acceptance Criteria:**

- Zod accepts the canonical shape from [raw-fetch.md](https://github.com/asap-protocol/asap-protocol/blob/main/docs/raw-fetch.md): `revoked[].urn`.
- Backward compatibility: if legacy payloads use `id`, tests still pass or mapping normalizes to a single internal field.
- `fetchRegistryAgents()` filters `agents` using the same identifier as `RegistryAgent.id` (URN).

---

- [x] 3.1 Extend `revokedAgentSchema` and mapping
  - **File**: `src/lib/registry-schema.ts`
  - **What**: Use `z.union` or `.passthrough()` plus transform: prefer `urn`, fallback `id`.
  - **Why**: ASAP spec uses `urn`; this repo historically used `id`.
  - **Verify**: `npx vitest run tests/lib/registry-schema.test.ts`

---

- [x] 3.2 Fix `revokedIds` construction in `registry.ts`
  - **File**: `src/lib/registry.ts`
  - **What**: Build `Set` from normalized revoked URNs after parse.
  - **Why**: Filtering must match agent `id` URN.
  - **Verify**: `tests/lib/registry.test.ts` includes fixture with `urn` only.

---

## Task 4.0: Documentation — `.env.example` and registry URL strategy

**Trigger:** End of sprint.  
**Depends on:** Tasks 1.0–3.0.

**Acceptance Criteria:**

- `.env.example` comments explain:
  - **Lite registry**: `https://asap-protocol.github.io/registry/registry.json`
  - **Raw main**: `https://raw.githubusercontent.com/asap-protocol/asap-protocol/main/registry.json`
- Cross-link to PRD in comment (one line).

---

- [x] 4.1 Update `.env.example` section for registry URLs
  - **File**: `.env.example`
  - **What**: Add short paragraph above `NEXT_PUBLIC_REGISTRY_URL` / `NEXT_PUBLIC_REVOKED_URL`.
  - **Verify**: Grep shows both URLs in comments.

---

## Sprint 1 Exit Criteria

- [x] All tasks above checked or explicitly deferred with issue link
- [x] `npx vitest run tests/lib/registry.test.ts tests/lib/registry-schema.test.ts` passes
- [x] Build verified during implementation
- [x] PR opened: [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31)
- [ ] PR merged to `main`

---

## Notes for implementers

- Current `revoked_agents.json` on `main` may be an empty list; tests **must** use inline fixtures, not network.
- Do not increase revoked fetch latency without timeout; keep fail-closed behavior from PRD.
- Continue at [Sprint 2](./sprint-2-playground-asap-tools.md) after merge; session map: [HANDOFF.md](../../HANDOFF.md).
