# Code Review — agentic-orchestration

**Executable** review protocol before considering a PRD/sprint (or PR) done. Intended for long-running agents and human reviewers.

**Base model:** **Grok 4.5 High** (`cursor-grok-4.5-high`) — always used for development, gates, persistence, and Phase 6 / C.7. See [development.md](./development.md) § Roles and models.

**Reviewer model** (adversarial second opinion only). Precedence: **T3 > T2 > T1 > T0**. Fill the **scorecard** before choosing. One T3 allowlist touch is enough for Fable.

| Tier | When | Model | Task slug |
|------|------|-------|-----------|
| **T0 Lite** | Docs/copy/`SKILL.md` only (`prod_loc=0`) | Inline Grok checklist **or** GPT medium | — / `gpt-5.6-terra-medium` |
| **T1 Standard** | `files≤10` and `effective_loc≤300`; not T0/T2/T3 | Opus **or** GPT (domain pick) | `claude-opus-5-thinking-high` / `gpt-5.6-sol-xhigh` |
| **T2 Elevated** | `files>10` **or** `effective_loc>300` **or** ≥2 parent tasks (no T3) | GPT elevated | `gpt-5.6-sol-xhigh` |
| **T3 Critical** | Diff **touches** T3 allowlist (auth/OAuth, secrets, rate-limit middleware, ASAP token/JWT proxy, critical persistence) or human override — not “feels security-adjacent” | Fable 5 High | `claude-fable-5-thinking-high` |

`effective_loc = prod_loc + 0.25*test_loc + 0*docs_loc`. The reviewer is **not** Grok for T1–T3. For standalone `/code-review`, Grok (this session) still fills the scorecard, picks the tier, and runs Phase 6.

**Split of labor (mandatory):**

| Role | Model | Job |
|------|-------|-----|
| **Reviewer** | T0–T3 per scorecard | Phases 1–5 — gates, FR traceability, verdict, **list** blockers/caveats/nits. Readonly on delivery; does **not** apply polish. |
| **Orchestrator (base)** | **Grok 4.5 High** (`cursor-grok-4.5-high`) | Scorecard, persist report, fix blockers, **Phase 6 / C.7** — apply every in-scope caveat/nit/nice-to-have **before** Ready for Phase D. |

Presenting “Code review findings” with open caveats and stopping is a **process failure**. Caveats are inputs to Grok’s C.7 loop, not a handoff of unfinished polish to the user.

---

## Persistence and cross-references (required)

Chat output alone is **not** enough. After every `/code-review` (any verdict), the orchestrator must:

1. **Write** the full report under [`.cursor/dev-planning/code-review/`](../dev-planning/code-review/) using names like `code-review-sprint-S2.md`, `code-review-PR-5.md`, or `code-review-{slug}-{YYYYMMDD}.md`. Re-reviews append `-r2`, `-r3`, …
2. **Cross-link from the task plan** — add or update a **Reviews** section (newest first).
3. **Do not overwrite** prior reports — Rejected → fix → re-review gets a new file (`-r{K}`).
4. **Do not** commit review files (`.cursor/` is gitignored). Optional: paste a short verdict into the PR description at Phase D.
5. After a non-Rejected verdict: run **Phase 6 / C.7 as Grok 4.5**, then append the resolution addendum to the review file **before** Ready for Phase D.

---

## Invocation

- Slash command: **`/code-review`**
- Or explicit instruction: *"run the code-review command"*

**On invoke:** read this file **in full** and run every phase in order (including **Phase 6** after a non-Rejected verdict). Do not skip phases, replace automated gates with visual inspection, or stop after listing caveats.

---

## When to run

| Moment | Action if rejected |
|--------|--------------------|
| Active PRD/sprint DoD reached | Do not mark closed; do not start the next sprint/PRD |
| Before merging a PR to `main` (or train closeout) | Do not open/merge the PR |
| After delivery retro notes | Complete retro before declaring the chain done |

**Commits / PRs are out of scope for this command.** `/code-review` must **not** commit, push, open, or merge a PR — even on **Approved**.

**Feedback resolution is in scope.** After a non-Rejected verdict, run **Phase 6** (same rules as [development.md](./development.md) **C.7**) before Ready for Phase D.

---

## Required inputs (collect before Phase 1)

| Input | How to obtain |
|-------|---------------|
| **Active PRD** | Under `.cursor/product-specs/` — FRs + DoD/success criteria |
| **Tasks file** | Matching file under `.cursor/dev-planning/tasks/` (incl. **Delivery**) |
| **Changed files** | `git status` + `git diff` (or `git diff <base>...HEAD` per Delivery) |
| **Review scorecard** | `prod_loc` / `test_loc` / `docs_loc` / `effective_loc` / domains / risk / tier+reason — required before T1–T3 `Task` |
| **Next PRD/sprint** (retro) | From [product-specs/README.md](../product-specs/README.md) / HANDOFF — only if DoD is complete |

---

## Phase 1 — Automated gates

Run **at the repository root** and record command + result in the report.

Canonical quality gate — required whenever `src/`, `tests/`, or shipping code changed:

```bash
pnpm run check
```

(`lint` + `format:check` + `tsc --noEmit` + `test:run` + `check:design-system`)

E2E — only if the PRD/task DoD requires it:

```bash
pnpm run test:e2e
```

| Gate | Failure criterion |
|------|-------------------|
| `pnpm run check` | Any failing lint, format, typecheck, unit test, or design-system check |
| `pnpm run test:e2e` | Any failing E2E when required by DoD (skip with N/A when not required) |

**Note:** if production code does not exist yet (pre-scaffold docs-only), document that and skip only the impossible commands — that is a **caveat**, not automatic approval, unless the work is documentation-only (`prod_loc=0`).

---

## Phase 2 — Stack-specific review

Manual checklist with evidence (`rg`, diff reading). Mark each item in the report. Apply `.cursor/rules/frontend-best-practices.mdc`, `security-standards.mdc`, and `testing-fe-standards.mdc`.

### Next.js / React

- [ ] App Router only — no new `pages/` routes.
- [ ] RSC by default; `"use client"` only for events, hooks, or browser APIs.
- [ ] Data loading via RSC `fetch` / Server Actions — not `useEffect` for initial fetch.
- [ ] Interactive UI prefers `@/components/ui`; conditional classes use `cn`.

### Validation and API

- [ ] Zod on forms, Server Actions, and API route bodies/params.
- [ ] No hand-built SQL/query string composition for persistence.

### Auth and secrets

- [ ] No secrets in the diff (`sk-`, `ghp_`, `eyJ`, real `.env` values).
- [ ] Protected routes validate session/claims; no sensitive tokens in `localStorage`.
- [ ] E2E/rate-limit bypasses cannot activate in production (`NODE_ENV` / equivalent guards).

### ASAP / integrations (when touched)

- [ ] `@asap-protocol/client` usage matches PRD options; playground ASAP mode off-by-default when specified.
- [ ] Registry/revocation fetch caching matches documented policy.

### Tests

- [ ] New logic has Vitest coverage under `tests/` or co-located `src/**/*.test.*` when appropriate.
- [ ] Playwright specs under `e2e/` only when DoD requires E2E; no secrets in fixtures.

### Thermo-lite (structure — every `/code-review`)

Lightweight maintainability pass. **Do not** launch the full `thermo-nuclear-code-quality-review` subagent here — ask these four questions on the **diff**.

| # | Ask | Fail → treat as |
|---|-----|-----------------|
| **TL-1** | Did this change push any file from **under 1000 → over 1000** lines, or grow an already &gt;1k file without extracting a focused module? | **Blocker** if unjustified; else caveat with a split plan |
| **TL-2** | Did the diff add **ad-hoc branches / special cases** into an unrelated or already busy flow instead of a dedicated helper/module? | **Caveat** `in-scope` or `defer:WaveX` |
| **TL-3** | Is new logic in the **wrong layer** (feature checks in shared paths, secrets leaking into UI, duplicate of a canonical helper)? | **Caveat** / **Blocker** if it breaks a security or module boundary |
| **TL-4** | Is there an obvious **code-judo** move that deletes a whole branch, wrapper, or dual path while preserving behavior? | **Caveat** `in-scope` when cheap; else `defer` |

**Full thermo-nuclear** remains **opt-in**: user request, release/integration→`main` closeout, or when thermo-lite flags more than two structural issues.

### PR (when a PR already exists)

- [ ] Conventional Commits title: `type(scope): description`.
- [ ] Description lists changes and the test command (`pnpm run check`).
- [ ] Reviewable diff (< 300 lines or a focused PR) — or justified as part of an integration train.

If no PR exists yet, review the local/branch diff and **do not** create one.

---

## Phase 3 — PRD / FR traceability

For **each** functional requirement in scope for this wave:

| FR | Implementation (file) | Test(s) | Status |
|----|-----------------------|---------|--------|
| FR-1 | `src/...` | `tests/...` | ok / gap |

- Every in-scope FR must have an **ok** row or become a **blocker**.
- Extra scope not requested → **caveat** (remove or document alignment).

---

## Phase 4 — Tasks file

File under `.cursor/dev-planning/tasks/`:

- [ ] All sub-tasks in this wave’s scope marked `[x]`.
- [ ] Parent tasks marked `[x]` when all children are `[x]`.
- [ ] **Relevant Files** updated.
- [ ] **Delivery** section present and consistent with the branch under review.
- [ ] Initiative README / product-specs index status matches reality when applicable.

---

## Phase 5 — Feedback / retro gate

**Only if** the active DoD is complete **and** Phases 1–4 have no blockers:

- [ ] Learnings captured for the next sprint/PRD (risks, test mapping, implementation notes) with evidence from this delivery — or document *"N/A — end of chain / deferred by plan"*.

---

## Verdict and required output

Produce **one** markdown summary with this structure. **Also persist it** under `.cursor/dev-planning/code-review/`.

```markdown
## Code review — [sprint / PRD slug]

**PRD:** .cursor/product-specs/…
**Tasks:** .cursor/dev-planning/tasks/…
**Review file:** .cursor/dev-planning/code-review/…
**Delivery:** standalone | integration-train — branch `…`
**Tier:** T0 | T1 | T2 | T3
**Reviewer:** model slug
**Scorecard:** prod_loc=… test_loc=… docs_loc=… effective_loc=… files=… domains=… risk=… reason=…
**Diff:** N changed files (summary: …)
**Base / C.7:** Grok 4.5 High (`cursor-grok-4.5-high`)

**Verdict:** Approved | Approved with caveats | Rejected

### Blockers
- (list or "none")

### Caveats
- (list or "none"; tag each: `in-scope` | `defer:WaveX` | `nice-to-have`)

### Phase 1 — Automated gates
- pnpm run check: (command + exit code + summary)
- pnpm run test:e2e: (ran / N/A)

### Phase 2 — Stack
- RSC / Zod / auth / ASAP / tests: (ok or gap)
- Thermo-lite TL-1..TL-4: (ok / caveat / blocker — one line each)

### Phase 3 — FR
| FR | File | Test | Status |
|----|------|------|--------|
| FR-1 | … | … | ok |

### Phase 4 — Tasks
- Sub-tasks [x]: (yes/no)
- Relevant Files: (updated/yes/no)
- Delivery: (present/yes/no)

### Phase 5 — Retro
- Next sprint/PRD notes: (updated / N/A / pending)

### Verified
- Security standards: (ok / gap)
- No secrets in diff: (ok / found)
```

### Phase 6 — Feedback resolution (Grok 4.5; required)

After Phases 1–5 produce **Approved** or **Approved with caveats**, the orchestrator (**Grok 4.5**, not the reviewer model) **must** resolve feedback before any Ready for Phase D checkpoint. Same classification and loop as [development.md](./development.md) **C.7**.

**Hard rules:**

1. Classify **every** Blocker / Caveat / Nit / nice-to-have as **Must-fix** | **Should-fix** | **Defer** | **Decline**.
2. **Default = apply** for Must-fix and Should-fix. Defer/Decline only with a one-line recorded reason.
3. Apply fixes **inline as Grok 4.5 High** (or `Task` with `cursor-grok-4.5-high`). Re-run `pnpm run check`. No commit.
4. Append a **C.7 / Phase 6 resolution** section to the review file. Update the task plan **Reviews** row.
5. **Do not** present Ready for Phase D while any in-scope / Should-fix item is still open.
6. Untagged caveats → **Should-fix** unless clearly out of wave.

### Verdict rules

| Verdict | Condition | Next step |
|---------|-----------|-----------|
| **Rejected** | Any blocker (red gate, uncovered FR, incomplete tasks, architectural/security violation) | Grok fixes blockers; re-run gates; re-review if material (`-r{K}`); do **not** mark done; do **not** commit/PR |
| **Approved with caveats** | Green gates; minor gaps documented | Persist → **Phase 6 / C.7** → Ready for Phase D → **stop**. Delivery only on explicit user request |
| **Approved** | All phases OK; retro complete if applicable | Persist → **Phase 6** if any nits listed → Ready for Phase D → **stop**. Do **not** commit/PR |

---

## References

| Document | Use |
|----------|-----|
| [development.md](./development.md) | Execution harness, scorecard, T3 allowlist, C.7, Delivery modes |
| [testing-fe-standards.mdc](../rules/testing-fe-standards.mdc) | Vitest / Playwright |
| [frontend-best-practices.mdc](../rules/frontend-best-practices.mdc) | RSC, UI, Tailwind |
| [security-standards.mdc](../rules/security-standards.mdc) | Secrets, Zod, auth |
| [architecture-principles.mdc](../rules/architecture-principles.mdc) | SOLID/DRY |
| [code-quality-review](../skills/code-quality-review/SKILL.md) | Optional deeper quality ritual |
| [security-review](../skills/security-review/SKILL.md) | Optional deeper security ritual |
| Thermo-nuclear (opt-in) | Cursor team-kit `thermo-nuclear-code-quality-review` |
