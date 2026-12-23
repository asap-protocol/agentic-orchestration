# Sprint 2: Playground ASAP Tools

> **Roadmap**: [ASAP Runtime Integration](../../../product-specs/roadmap/asap-runtime-integration-agentic.md) · **PRD**: [prd-asap-runtime-integration-agentic](../../../product-specs/prd-asap-runtime-integration-agentic.md)  
> **Handoff**: [HANDOFF.md](../../HANDOFF.md)  
> **Integration branch**: `integration/asap-runtime-s2-s3`  
> **Commit scope**: `feat(playground): …` on integration  
> **Status**: **Start here** — Hardening 0 + **0.5** on `main` (#39); cut new train from `main`  
> **Depends on**: [Sprint 1](./sprint-1-registry-contract-and-cache.md) — **on main** ([#31](https://github.com/asap-protocol/agentic-orchestration/pull/31)); [Hardening 0](../builder-hardening/sprint-0-p0-stability.md) + [0.5](../builder-hardening/sprint-0.5-canvas-decomposition.md) — **on main** ([#39](https://github.com/asap-protocol/agentic-orchestration/pull/39))  
> **Enables**: End-to-end ASAP demos; Sprint 3 on same train / same PR  
> **Previous**: [Builder Hardening 0.5](../builder-hardening/sprint-0.5-canvas-decomposition.md) · [Hardening 0](../builder-hardening/sprint-0-p0-stability.md) · [Sprint 1](./sprint-1-registry-contract-and-cache.md)  
> **Next**: [Sprint 3](./sprint-3-marketplace-builder-and-observability.md) (same branch / same train PR)

---

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `integration-train` |
| **Branch** | `integration/asap-runtime-s2-s3` (cut from `main` after #39) |
| **PR** | **One** draft/ship PR: head=`integration/asap-runtime-s2-s3` → base=`main` (open at S2 start; S3 updates it) |
| **Notes** | Do **not** open a Sprint-2-only PR to `main`. Do **not** reuse closed [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39). |

---

## References (read before coding)

- [TypeScript SDK](https://github.com/asap-protocol/asap-protocol/blob/main/docs/sdks/typescript.md) — `asapToolsForVercel`, `discoverProvider`, JWT notes  
- [example-nextjs](https://github.com/asap-protocol/asap-protocol/tree/main/apps/example-nextjs) — Host identity + chat wiring  
- PRD **FR-4**, **FR-5**, **NFR-3**
- Org transfer: registry defaults live under `asap-protocol/asap-protocol` (see HANDOFF)

---

## Relevant Files

| File | Purpose |
| ---- | ------- |
| `package.json` / `pnpm-lock.yaml` | Add `@asap-protocol/client` (semver aligned to ASAP v2.3.0) |
| `src/app/api/playground/chat/route.ts` | Branch `standard` vs `asap`; Zod-validated body |
| New: `src/app/api/playground/asap-token/route.ts` (or `src/app/api/asap/session/route.ts`) | Optional JWT/session proxy (PRD option **A**) — authenticated only |
| `src/lib/**` | Shared Zod schema for chat request if reused |
| Playground UI | **Audit**: repo may only expose API route today; add or wire UI (see Task 4.0) |

---

## Pre-flight Checklist

1. Confirm [Builder Hardening Sprint 0](../builder-hardening/sprint-0-p0-stability.md) + [0.5](../builder-hardening/sprint-0.5-canvas-decomposition.md) are on **`main`** ([#39](https://github.com/asap-protocol/agentic-orchestration/pull/39)).
2. `git checkout main && git pull`
3. Cut/push `integration/asap-runtime-s2-s3` if missing (HANDOFF Bootstrap); `git checkout integration/asap-runtime-s2-s3`
4. Open draft train PR if missing: `gh pr create --draft --base main --head integration/asap-runtime-s2-s3`
5. `pnpm install`
6. `pnpm run build` / `pnpm run test:run` — green baseline on integration tip.
7. Confirm `ai` and `zod` versions satisfy `@asap-protocol/client` peer requirements (read client’s `package.json` on npm).
   - **Open on 2026-12-23**: `@asap-protocol/client` 2.4.1 asks for `ai` `^6.0.0`, and this repo has `ai` 7.0.31. `zod` 4.3.6 is fine. Solve this before Task 1.0.
   - **Audit for Task 4.1**: no page or component calls `/api/playground/chat`, and `src/app/playground` does not exist.

**Do not** open a PR targeting `main` for this sprint alone — use the **new train PR** (HANDOFF). **Do not** push to closed #39.

---

## Task 1.0: Add dependency

**Acceptance Criteria:**

- `@asap-protocol/client` installed with a recorded semver range in PR description.
- `pnpm run build` passes.

---

- [ ] 1.1 Install `@asap-protocol/client`
  - **Command**: `pnpm add @asap-protocol/client`
  - **What**: Add dependency; fix any peer dependency warnings for `ai` / `zod`.
  - **Why**: Official adapter path for Vercel AI integration.
  - **Verify**: `pnpm ls @asap-protocol/client`

---

## Task 2.0: Zod-validated chat request body

**Acceptance Criteria:**

- Single schema object for POST `/api/playground/chat` covering existing fields **plus**:
  - `mode`: `z.enum(['standard', 'asap'])` default `'standard'`
  - `providerBaseUrl`: optional `z.string().url().optional()` (HTTPS only in production)
  - `registryAgentId`: optional string (URN) — server may resolve from cached registry fetch **or** reject until resolved
  - `capabilities`: `z.array(z.string()).max(32).optional()`
  - `agentJwt`: optional `z.string().min(1).max(8192).optional()` — required when provider requires auth (policy TBD)
- Invalid body → **400** with safe message (no stack leak).

---

- [ ] 2.1 Define schema co-located with route or `src/lib/schemas/playground-chat.ts`
  - **Why**: PRD zero-trust input validation.

---

- [ ] 2.2 Map legacy requests: ensure existing clients without `mode` still work (`standard`).

---

## Task 3.0: Integrate `asapToolsForVercel` in ASAP mode

**Acceptance Criteria:**

- When `mode === 'asap'`, `streamText` receives `tools` from `asapToolsForVercel({ provider, capabilities, agentJwt, fetch })` per SDK docs.
- Provider `URL` derived from:
  - `providerBaseUrl` if present, else
  - Resolve from registry by `registryAgentId` (server-side fetch via `fetchRegistryAgents()` or dedicated slug lookup — avoid O(n) on every message if possible; acceptable for v1 with memoization in request scope).
- On provider errors: user-facing message + logged server error.

---

- [ ] 3.1 Implement ASAP branch in `route.ts`
  - **File**: `src/app/api/playground/chat/route.ts`
  - **Pattern**: Dynamic `import('@asap-protocol/client/adapters/vercel-ai')` if tree-shaking requires; otherwise static import from subpath.
  - **Verify**: Manual smoke with one reference agent (document URL in PR).

---

## Task 4.0: Playground UI — mode toggle and agent selection

**Acceptance Criteria:**

- User can switch **Standard** vs **ASAP** before sending messages.
- ASAP mode shows: provider URL **or** registry agent picker (dropdown populated from server data).
- **Default**: Standard (ASAP off) — matches PRD safety posture.

**Discovery note:** This repo may not ship a dedicated `/playground` page yet. If no UI calls `/api/playground/chat`, implement **`src/app/playground/page.tsx`** (Client + Server composition) with minimal chat using existing `route.ts`, or wire from an existing hidden dev route — document choice in PR.

---

- [ ] 4.1 Audit call sites for `/api/playground/chat`
  - **What**: `rg "playground" src` and trace fetch callers.
  - **Verify**: If none, create minimal page + navigation entry (optional behind feature flag env `NEXT_PUBLIC_ENABLE_PLAYGROUND`).

---

- [ ] 4.2 UI controls
  - **What**: Shadcn components; no arbitrary Tailwind pixel hacks per project rules.

---

## Task 5.0: JWT / session proxy (PRD option A)

**Acceptance Criteria:**

- New route **requires session** (`auth()`).
- Returns short-lived token or opaque handle usable only by same-origin Playground POST.
- Does **not** return Ed25519 private keys to browser.

---

- [ ] 5.1 Implement `/api/playground/asap-token` (name flexible)
  - **Methods**: POST — body may include `registryAgentId` for scoped issuance if needed.
  - **Verify**: 401 when unauthenticated.

---

## Task 6.0: Tests

**Acceptance Criteria:**

- Unit tests: Zod schema accepts/rejects representative payloads.
- Optional: mock `asapToolsForVercel` / `streamText` boundary (heavy) — minimum is schema + route **400** tests with `POST` helper.

---

- [ ] 6.1 Add `tests/**` for playground chat schema
  - **Verify**: `pnpm exec vitest run` (or `pnpm run test:run`)

---

## Sprint 2 Exit Criteria

- [ ] Documented **reference agent** URL + capability list used in QA
- [ ] ASAP mode **off** by default
- [ ] No secrets in client bundle; JWT only via authenticated sub-route if used
- [ ] `pnpm run build` + vitest pass on **integration** tip (`integration/asap-runtime-s2-s3`)
- [ ] Continue Sprint 3 on the **same** branch; merge to `main` only after full train QA (HANDOFF)

---

## Out of scope (defer)

- Full OAuth/device flow for arbitrary marketplace agents  
- Replacing mock MCP with ASAP MCP bridge  
- Builder canvas polish (owned by [Builder Hardening](../builder-hardening/) / P1 backlog)
