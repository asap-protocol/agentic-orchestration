# Sprint 2: Playground ASAP Tools

> **Roadmap**: [ASAP Runtime Integration](../../../product-specs/roadmap/asap-runtime-integration-agentic.md) · **PRD**: [prd-asap-runtime-integration-agentic](../../../product-specs/prd-asap-runtime-integration-agentic.md)  
> **Handoff**: [HANDOFF.md](../../HANDOFF.md)  
> **Branch**: a new one from `main`  
> **Commit scope**: `feat(playground): …`  
> **Status**: **Postponed** on 2026-12-24, until a real agent exists to test it. Sprint 3 goes first  
> **Depends on**: [Sprint 1](./sprint-1-registry-contract-and-cache.md) — **on main** ([#31](https://github.com/asap-protocol/agentic-orchestration/pull/31)); [Hardening 0](../builder-hardening/sprint-0-p0-stability.md) + [0.5](../builder-hardening/sprint-0.5-canvas-decomposition.md) — **on main** ([#39](https://github.com/asap-protocol/agentic-orchestration/pull/39))  
> **Enables**: End-to-end ASAP demos  
> **Previous**: [Builder Hardening 0.5](../builder-hardening/sprint-0.5-canvas-decomposition.md) · [Hardening 0](../builder-hardening/sprint-0-p0-stability.md) · [Sprint 1](./sprint-1-registry-contract-and-cache.md)  
> **Related**: [Sprint 3](./sprint-3-marketplace-builder-and-observability.md) goes to `main` before this one

---

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | One branch from `main`, one PR to `main` |

---

## What the investigation of 2026-12-24 found

Read this before the tasks. The tasks were written before it.

- **No agent answers.** All 120 agents of the public registry are examples at `example.com`. The route `/asap/capability/execute` of the Python server checks the token and the permissions, and then answers only `"status": "executed"`. Task 3.1 needs an agent that does real work.
- **The client works with `ai` 7.** `@asap-protocol/client` 2.4.1 asks for `ai` `^6.0.0`, and this repo has 7.0.31. A scratch project completed one full tool call with `asapToolsForVercel` and `ai` 7.0.31, and the types passed. The mismatch gives only a warning at install time. The full fix is a wider peer range in the client.
- **A token for the browser does not work.** The server accepts each agent token one time, for at most 60 seconds. One chat message can make several calls, so the first plan, one token in the browser for the chat, does not work.
- **Decision of the user for Task 5.0.** The server signs each call. Each workspace has one key, encrypted in the database with `src/lib/secret-box.ts`. The browser sees neither the key nor a token. This needs a new table, and the user runs its SQL script in production. Tasks 2.0 and 5.0 below already follow this decision.
- **A new host needs an approval** at the provider before its agents get permissions.
- **No UI exists.** No page or component calls `/api/playground/chat`, and `src/app/playground` does not exist. This answers Task 4.1.
- **Existing code to use:** `assertPublicUrl` in `src/lib/public-url.ts` and the guarded fetch in `src/lib/mcp-client.ts`, for the URL of the provider.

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
| New: a store for the key of each workspace, and its SQL script | The server signs each call (Task 5.0) |
| `src/lib/**` | Shared Zod schema for chat request if reused |
| Playground UI | **Audit**: repo may only expose API route today; add or wire UI (see Task 4.0) |

---

## Pre-flight Checklist

1. Confirm [Builder Hardening Sprint 0](../builder-hardening/sprint-0-p0-stability.md) + [0.5](../builder-hardening/sprint-0.5-canvas-decomposition.md) are on **`main`** ([#39](https://github.com/asap-protocol/agentic-orchestration/pull/39)).
2. Find an agent that is online and does real work. Write its URL and its capabilities here.
3. Cut a branch from the updated `main`.
4. `pnpm install`
5. `pnpm run build` / `pnpm run test:run`: green baseline.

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

## Task 5.0: The server signs each call (PRD option C)

**Acceptance Criteria:**

- Each workspace has one key. The database keeps it encrypted, with `src/lib/secret-box.ts`.
- The server makes a new agent token for each call. A token works one time, for at most 60 seconds.
- The browser never gets the key or a token, and no log shows them.
- Only a signed-in user of the workspace can use its key.

---

- [ ] 5.1 Table and SQL script for the key
  - **What**: A new script in `scripts/`. The user runs it in production.
  - **Verify**: Unit test: the store saves the key encrypted, and one workspace cannot read the key of another.

---

- [ ] 5.2 Sign each call in the ASAP branch of `route.ts`
  - **Verify**: 401 when unauthenticated. Two calls in one message use two tokens.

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
- [ ] No key and no token in the browser
- [ ] `pnpm run build` + vitest pass on the branch

---

## Out of scope (defer)

- Full OAuth/device flow for arbitrary marketplace agents  
- Replacing mock MCP with ASAP MCP bridge  
- Builder canvas polish (owned by [Builder Hardening](../builder-hardening/) / P1 backlog)
