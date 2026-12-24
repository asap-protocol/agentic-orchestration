# PRD: ASAP Runtime Integration — Agent Builder (agentic-orchestration)

> **Product Requirements Document**
>
> **Version**: 1.4  
> **Created**: 2026-05-10  
> **Last Updated**: 2026-12-24  
> **Target Repo**: [asap-protocol/agentic-orchestration](https://github.com/asap-protocol/agentic-orchestration)  
> **Handoff**: [HANDOFF.md](../dev-planning/HANDOFF.md)  
> **Companion**:
> - [prd-cross-platform-integration-agentic.md](./prd-cross-platform-integration-agentic.md) (discovery, navigation, SSO — **on main**)
> - [prd-cross-platform-integration-asap.md](./prd-cross-platform-integration-asap.md) (ASAP app side)
> - OAuth setup: [STEP0-oauth-unification-guide.md](../dev-planning/tasks/cross-platform-integration-agentic/STEP0-oauth-unification-guide.md)
> - Roadmap: [roadmap/asap-runtime-integration-agentic.md](./roadmap/asap-runtime-integration-agentic.md)
> - Delivery: [HANDOFF](../dev-planning/HANDOFF.md) — Hardening **on main** ([#39](https://github.com/asap-protocol/agentic-orchestration/pull/39)); ASAP S3 in [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61), then S2 later on its own branch
> - Builder gate: [Builder Hardening](../dev-planning/tasks/builder-hardening/) Sprint 0 + **0.5** — **on main** (#39)

---

## 1. Executive Summary

### 1.1 Purpose

This PRD defines **runtime and operational integration** between the Agent Builder and [ASAP Protocol](https://github.com/asap-protocol/asap-protocol) **v2.3.x**:

- **Registry contract**: Fetch and validation behavior aligned with [Raw Fetch (registry + revocation)](https://github.com/asap-protocol/asap-protocol/blob/main/docs/raw-fetch.md).
- **Execution path**: Optional **Playground** mode that invokes remote ASAP capabilities via the official TypeScript SDK [`@asap-protocol/client`](https://www.npmjs.com/package/@asap-protocol/client) (e.g. `asapToolsForVercel` with Vercel AI SDK `streamText`).
- **Product flow**: Deep links from the Registry UI (`/marketplace`) into the Builder (`/builder`) with stable query parameters.
- **Observability**: Propagate a **correlation identifier** from local workflow execution (and ASAP-bound calls when present) for cross-app debugging.

The [cross-platform integration PRD](./prd-cross-platform-integration-agentic.md) already covers replacing the legacy marketplace with the ASAP Registry UI and SSO. **This PRD does not repeat those requirements**; it builds on them.

### 1.2 Strategic Context

| Layer | Owner | Status (2026-12-24) |
| ----- | ----- | ----------------- |
| Discover | Registry at `/marketplace` + `fetchRegistryAgents()` | Shipped; Sprint 1 revocation/cache [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) **merged** |
| Build | `/builder` workflows | Graph CRUD on Supabase; **Hardening 0 + 0.5 on main** ([#39](https://github.com/asap-protocol/agentic-orchestration/pull/39)) |
| Run (ASAP wire) | Playground + future executor hooks | Sprint 3 is in review, in [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61). Sprint 2 is postponed until a real agent exists |

### 1.3 Prerequisites / Production baseline

Per [open-agentic-flow-production-audit.md](./open-agentic-flow-production-audit.md):

- Reliable **Supabase** configuration is required for durable workflows and execution history in production. ASAP integration **does not** replace fixing in-memory fallbacks or missing persistence for `/runs` and the builder.
- **Sequencing (2026-12-24):** Hardening 0 + **0.5** **merged to `main`** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39). Sprint 3 goes to `main` first, in two small PRs. Sprint 2 waits for a real agent ([HANDOFF.md](../dev-planning/HANDOFF.md)).
- Production readiness for multi-user Builder usage still assumes correct `NEXT_PUBLIC_SUPABASE_*` and non-volatile stores for history/versions (Hardening 0 addresses dual-Map / restore; 0.5 fails loud in prod when versions lack Supabase).

---

## 2. Goals

| Goal | Metric / acceptance | Priority |
| ---- | ------------------- | -------- |
| Revocation policy matches ASAP docs | Revoked list is never served from stale Next.js Data Cache in a way that contradicts [raw-fetch.md](https://github.com/asap-protocol/asap-protocol/blob/main/docs/raw-fetch.md) (no time-based revalidation on revoked fetch) | P0 |
| Registry cache policy is explicit | Main registry may use short TTL / `revalidate` (e.g. 60s) or documented alternative; behavior documented in `.env.example` | P0 |
| Playground ASAP mode | User can enable a documented **ASAP mode** and complete at least one successful tool round-trip against a **documented reference agent** (internal or public sandbox), using `@asap-protocol/client` | P1 |
| Registry → Builder deep link | From agent detail on `/marketplace`, user navigates to `/builder` with a stable query param carrying agent identity | P1 |
| Execution correlation | `correlation_id` optional field accepted on execute path and stored with execution records when persistence is available | P2 |
| Automated tests | Unit tests for registry/revocation fetch options and Zod schemas; boundary tests for Playground payload | P1 |

---

## 3. User Stories

### US-1: Safe list without stale revocations

> As a **Registry user**, I want **revoked agents excluded using a fresh revocation list** so that **I do not rely on a cached revocation response that may be minutes old**.

**Acceptance criteria:**

- Revocation fetch does not use the same ISR window as the main registry (see FR-1).
- If the revocation URL is unreachable, behavior matches existing security posture (fail closed with explicit error), unless product decides otherwise in implementation (document in changelog).

### US-2: Talk to an ASAP agent from the Playground

> As a **Builder user**, I want to **chat with an ASAP-capable agent** so that **I can validate end-to-end interoperability**.

**Acceptance criteria:**

- Toggling ASAP mode uses `asapToolsForVercel` (or equivalent documented adapter) and existing `streamText` from `ai`.
- Clear error when provider URL is invalid, agent unreachable, or JWT missing when required.

### US-3: Open in Builder from Registry

> As a **Registry user**, I want **“Open in Builder”** so that **I can continue in the visual editor with context**.

**Acceptance criteria:**

- CTA on agent detail navigates to `/builder?asapAgent=<agentUrn>` (or encoded equivalent).
- Builder surfaces non-blocking confirmation of imported context (Phase 1: metadata only).

### US-4: Trace executions across systems

> As an **operator**, I want a **correlation id** so that **I can tie Builder execution logs to ASAP traces**.

**Acceptance criteria:**

- Optional `correlation_id` on execute requests is persisted when execution store supports it.

---

## 4. Functional Requirements

### FR-1: Registry and revocation fetch semantics

**Locations:** `src/lib/registry.ts`, `src/lib/registry-schema.ts`

| Fetch | Required behavior |
| ----- | ----------------- |
| Main registry JSON | May use Next.js `fetch` with **`next.revalidate`** (e.g. `60`) or env-driven TTL documented in `.env.example`. |
| Revoked agents JSON | **Must not** use the same time-based revalidation strategy as the registry. Use **`cache: 'no-store'`** (or equivalent documented pattern) so revocation is evaluated on each server request handling the registry page. |

**Rationale:** [raw-fetch.md](https://github.com/asap-protocol/asap-protocol/blob/main/docs/raw-fetch.md) recommends caching for the lite registry and **not** caching the revoked list (“Do not cache — check before every agent run”). The Builder aggregates both in one server flow; revocation freshness is P0.

### FR-2: Schema parity for `revoked_agents.json`

**Location:** `src/lib/registry-schema.ts`

- Align Zod models with the **canonical** ASAP document and live file:
  - ASAP doc lists each revoked entry with `urn` (string). Today the codebase uses `id` in `revokedAgentSchema` and `revokedIds.has(agent.id)`.
- **Implementation direction:** Support the **canonical** `urn` field from ASAP; if the live `revoked_agents.json` uses a different key, normalize in a single mapping layer and cover with fixtures in `tests/lib/registry-schema.test.ts` and `tests/lib/registry.test.ts`.

### FR-3: Canonical registry URLs (documentation + defaults)

**Location:** `.env.example`, this PRD §4

| Source | URL (reference) |
| ------ | ----------------- |
| GitHub raw (repo `main`) | `https://raw.githubusercontent.com/asap-protocol/asap-protocol/main/registry.json` |
| Lite Registry (GitHub Pages, per ASAP raw-fetch) | `https://asap-protocol.github.io/registry/registry.json` |

- Document **when to use which** (e.g. production follows ASAP “canonical” lite registry; dev may pin raw GitHub for reproducibility).
- Optionally introduce `NEXT_PUBLIC_REGISTRY_CACHE_SECONDS` (defaults documented) if product wants env-driven TTL without code edits.

### FR-4: Playground — ASAP mode

**Locations:** `src/app/api/playground/chat/route.ts`, Playground UI (client components under `src/` as implemented)

- Add a **mode** to the chat API request body (validated with **Zod**): e.g. `standard | asap`.
- When `mode === 'asap'`:
  - Build provider URL from `RegistryAgent.endpoints` (prefer `http` / `asap` per manifest conventions in SDK docs) or accept an explicit validated HTTPS `providerBaseUrl`.
  - Integrate **`asapToolsForVercel`** from `@asap-protocol/client/adapters/vercel-ai` with existing `streamText` / `convertToModelMessages`.
  - Capabilities: allowlist list of strings; default may be empty with SDK resolving available capabilities where safe.
- When `mode === 'standard'`: preserve current behavior (existing mock/real tools).

### FR-5: Identity and JWT (architecture decision)

The TypeScript SDK documents browser `LocalStorage` for host/agent identity; `chat/route.ts` is a **server** route.

**Decision (2026-12-24): option C, in the database.** The server signs each call with one key per workspace. The key is encrypted in the database, and the browser sees neither the key nor a token. Option A does not work for a chat: the ASAP server accepts each agent token one time, for at most 60 seconds, and one message can make several calls.

**Options that were compared:**

| Option | Description | Risk |
| ------ | ----------- | ---- |
| **A** | Short-lived **`agentJwt`** issued or proxied via a **new authenticated API** (e.g. `/api/asap/session` or `/api/playground/asap-token`) that runs only for signed-in users; Playground sends JWT only over POST to same origin. | Medium implementation effort; good security boundaries |
| **B** | Move ASAP calls to **`use client`** with SDK in browser | CORS exposure; secret handling harder |
| **C (chosen)** | The server keeps the key and signs each call | Needs a new table and its SQL script in production |

### FR-6: Registry → Builder deep link

**Locations:** `src/components/registry/*` (or agent detail dialog), `src/app/builder/page.tsx` (or layout)

- Add CTA **“Open in Builder”** → `/builder?asapAgent=<URI-encoded URN>`.
- Builder reads query on load and shows a small **context banner** (Phase 1: display name + URN; Phase 2 optional: seed canvas node — out of v1 unless trivial).

### FR-7: Correlation id on execution

**Locations:** `src/app/api/workflows/[id]/execute/route.ts` (or equivalent), `src/lib/execution-store.ts`

- Accept optional `correlation_id` (string, max length e.g. 128) on execute payload.
- Persist in the `steps` JSON of the execution record, without a schema change. The error log of a run includes it.

### FR-8: Query parameter matrix (documentation)

| Param | Purpose | App |
| ----- | ------- | --- |
| `from=asap` | Login / cross-app context | Already in cross-platform PRD |
| `asapAgent` | Registry → Builder handoff | This PRD |

---

## 5. Non-Functional Requirements

### NFR-1: Security

- No ASAP private keys or long-lived secrets in client bundles.
- All new request bodies validated with **Zod**; reject oversized payloads.
- Timeouts on outbound fetch to registry, revocation, and ASAP providers (reuse or extend `FETCH_TIMEOUT_MS`).

### NFR-2: Observability

- Structured logging fields: `correlation_id`, `registryAgentId` (when applicable), outcome of revocation fetch.

### NFR-3: Dependencies

- Pin **`@asap-protocol/client`** to a semver range compatible with ASAP **v2.3.0** (exact range recorded in sprint doc and `package.json` at implementation time).

### NFR-4: Accessibility and UX

- ASAP mode clearly labeled; errors human-readable (no raw stack traces to end users).

---

## 6. Out of Scope (Phase 2+)

- **Auto-registration** `POST /registry/agents` and marketplace publishing from Builder.
- **Compliance Harness** in CI for first-party deployed agents (`asap compliance-check`).
- **mTLS**, Ed25519 manifest verification in Builder UI (beyond optional future security hardening).
- Full replacement of **mock MCP** manager with real MCP over STDIO/TCP.

---

## 7. Risks and Mitigations

| Risk | Mitigation |
| ---- | ---------- |
| CORS on browser-based ASAP calls | Prefer server-side proxy (option A); avoid option B until CORS verified |
| Agents requiring OAuth2 / WebAuthn | v1: document supported agents only; show clear “auth not supported” for others |
| `registry.json` divergence (lite vs raw main) | Per-environment `NEXT_PUBLIC_REGISTRY_URL`; smoke test in staging |
| JWT issuance complexity | Phase rollout: single internal test agent + manual JWT for dogfood before general availability |

---

## 8. Implementation Roadmap (documentation)

See [roadmap/asap-runtime-integration-agentic.md](./roadmap/asap-runtime-integration-agentic.md) and sprint tasks under `.cursor/dev-planning/tasks/asap-runtime-integration-agentic/`.

Resume session notes: [HANDOFF.md](../dev-planning/HANDOFF.md).

| Sprint | Doc | GitHub |
| ------ | --- | ------ |
| Hardening 0 | [sprint-0-p0-stability.md](../dev-planning/tasks/builder-hardening/sprint-0-p0-stability.md) | [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) **merged** |
| Hardening 0.5 | [sprint-0.5-canvas-decomposition.md](../dev-planning/tasks/builder-hardening/sprint-0.5-canvas-decomposition.md) | Same #39 (canvas hooks + VersionStore prod gate) |
| 1 | [sprint-1-registry-contract-and-cache.md](../dev-planning/tasks/asap-runtime-integration-agentic/sprint-1-registry-contract-and-cache.md) | [#31](https://github.com/asap-protocol/agentic-orchestration/pull/31) **merged** |
| 2 | [sprint-2-playground-asap-tools.md](../dev-planning/tasks/asap-runtime-integration-agentic/sprint-2-playground-asap-tools.md) | Postponed until a real agent exists |
| 3 | [sprint-3-marketplace-builder-and-observability.md](../dev-planning/tasks/asap-runtime-integration-agentic/sprint-3-marketplace-builder-and-observability.md) | [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61) |

---

## 9. Release Checklist

- [x] `.env.example` updated for registry URL strategy and optional cache TTL (Sprint 1 / #31)
- [x] Registry page still renders with revocation fetch hardened (Sprint 1 / #31)
- [x] Tooling on `main`: pnpm + CI (#33/#35); stub auth hydration (#32)
- [x] Builder Hardening 0 + 0.5 on `main` ([#39](https://github.com/asap-protocol/agentic-orchestration/pull/39))
- [ ] Playground: ASAP mode off by default; documented reference agent works (Sprint 2)
- [x] Builder shows context banner for `asapAgent` query (Sprint 3)
- [x] `pnpm run check` green on both branches of Sprint 3
- [ ] [#60](https://github.com/asap-protocol/agentic-orchestration/pull/60) and [#61](https://github.com/asap-protocol/agentic-orchestration/pull/61) merged after HANDOFF exit criteria
- [ ] Smoke test after the deploy: `/marketplace` and `/builder?asapAgent=...`

---

## 10. References

- [ASAP README / v2.3.0](https://github.com/asap-protocol/asap-protocol/blob/main/README.md)
- [Raw fetch (registry + revoked)](https://github.com/asap-protocol/asap-protocol/blob/main/docs/raw-fetch.md)
- [TypeScript SDK](https://github.com/asap-protocol/asap-protocol/blob/main/docs/sdks/typescript.md)
- [example-nextjs app](https://github.com/asap-protocol/asap-protocol/tree/main/apps/example-nextjs)
