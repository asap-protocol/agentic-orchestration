# Development — initiative execution (PRD + task plan)

Protocol to implement a **full initiative** (one PRD and its task plan) with high-effort planning, **orchestrator-led** sub-agent execution, and delivery only when the user asks (review → **C.7 feedback** → **wait** → commits → PR on request).

Master index: [product-specs/README.md](../product-specs/README.md). Active handoff: [HANDOFF.md](../dev-planning/HANDOFF.md). Task template: [task-template.md](../dev-planning/templates/task-template.md).

---

## Mental model — brain and arms

| Role | Job |
|------|-----|
| **Orchestrator** (this session) | **Brain** — **Grok 4.5 High** base model; holds PRD/task-plan context, plans order, decides sequential vs parallel, integrates results, runs gates + review scorecard, applies review fixes **including C.7 caveats/nits**, talks to the user |
| **Sub-agents** (`Task`) | **Arms** — execute one focused sub-task with a self-contained prompt; return a short summary + changed files. They do **not** need the full conversation history |

**Why delegate (primary reason):** context-window hygiene and quality. Each arm gets a narrow prompt (paths, Verify, constraints) so it stays focused. The orchestrator keeps the global picture and does not drown in intermediate file dumps.

**Parallelism is optional, not the goal.** Launch many agents over a wave if useful — **sequentially** (one finishes → orchestrator integrates → next) or **in parallel** (independent domains in one message). The orchestrator chooses. Do **not** force parallel dispatch when dependencies, shared files, or TDD order require a serial chain.

---

## Invocation

- Slash command: **`/development`**
- Or explicit instruction: *"run the development command for [PRD / sprint]"*

**Always** load the **active PRD** and the matching **task plan** before any code. Example:

| Artifact | Path |
|----------|------|
| PRD | [.cursor/product-specs/prd-asap-runtime-integration-agentic.md](../product-specs/prd-asap-runtime-integration-agentic.md) |
| Task plan | [.cursor/dev-planning/tasks/asap-runtime-integration-agentic/sprint-2-….md](../dev-planning/tasks/asap-runtime-integration-agentic/) |

Convention: PRDs live flat under `product-specs/`; tasks under `dev-planning/tasks/` (single `tasks-*.md` or initiative folder + `sprint-*.md`). The user points at the active pair.

---

## Roles and models

### Base model — Grok 4.5 High (always)

**Grok 4.5 High is the project base model.** Use it for every development role except the adversarial code reviewer:

| Role | Model | Task slug | Responsibility |
|------|-------|-----------|----------------|
| **Orchestrator** (this session) | **Grok 4.5 High** | `cursor-grok-4.5-high` | Plan, dispatch/control arms, integrate, gates, scorecard, blockers + **C.7**; commits/PR **only on explicit user request** |
| **Sub-agents** (implementation) | **Grok 4.5 High** | `cursor-grok-4.5-high` | Isolated sub-tasks with TDD; return summary + changed files |
| **C.7 / Phase 6** | **Grok 4.5 High** | `cursor-grok-4.5-high` | Apply caveats/nits after review (never leave polish to the user) |

**Implementation rules:** always pass `model="cursor-grok-4.5-high"` on coding `Task` arms (never omit). Prefer delegating focused sub-tasks via `Task`. Inline Grok work is OK for tiny glue, conflict resolution, or review-blocker / C.7 fixes. **Forbidden for Phases 0–B:** `composer-2.5`, `composer-2.5-fast`, any *fast* Grok, or swapping the base to Opus/GPT/Fable for implementation.

**Slug note:** if the live Task allowlist renames Grok, pick the current **Grok 4.5 High** slug — never a Fast/Composer stand-in.

### Reviewer models (second opinion only)

| Tier | Model | Task slug | When |
|------|-------|-----------|------|
| **T0 Lite** | GPT (medium) **or** inline Grok checklist | `gpt-5.6-terra-medium` (or no `Task`) | Docs/copy/`SKILL.md`-only; see below |
| **T1 Standard** | Claude Opus **or** GPT (elevated) | `claude-opus-5-thinking-high` **or** `gpt-5.6-sol-xhigh` | Default focused prod diffs |
| **T2 Elevated** | GPT (elevated) | `gpt-5.6-sol-xhigh` | Large/broad non-critical diffs |
| **T3 Critical** | Fable 5 High | `claude-fable-5-thinking-high` | Allowlist critical paths only |

**Review:** never the same model that implemented the change for T1–T3 (Grok does not adversarial-review its own wave). Precedence: **T3 > T2 > T1 > T0**. Reviewers are **readonly** on delivery — they report a verdict; **Grok** applies fixes.

### Review scorecard (required before launching a reviewer)

After the quality gate is green, the **Grok** orchestrator fills this scorecard (persist 5 lines in the review file / checkpoint). **No expensive reviewer `Task` without a scorecard.**

```text
prod_loc:   <added+deleted lines under src/ that ships>
test_loc:   <added+deleted lines under tests/ or e2e/ or *.test.*>
docs_loc:   <docs, README, .cursor product-specs/tasks, SKILL.md>
files:      <changed path count vs PR/base>
domains:    app-ui | api-routes | auth | builder | playground | marketplace | asap-client | lib | tests | docs  (one or more)
risk:       low | med | high
effective_loc = prod_loc + 0.25*test_loc + 0*docs_loc
tier + one-line reason:
```

Classify paths: production TS/TSX under `src/` → `prod_loc`; `tests/`, `e2e/`, `*.test.*` → `test_loc`; markdown/specs → `docs_loc`.

### Review decision tree

```text
diff ready + pnpm check green + scorecard filled
        │
        ├─ T3 allowlist path touched OR human override? ──yes──► T3 Fable
        │
        ├─ docs/copy/SKILL-only (prod_loc=0)?
        │         ──yes──► T0 Lite (inline Grok checklist OR gpt-5.6-terra-medium)
        │
        ├─ elevated: files>10 OR effective_loc>300 OR ≥2 parent tasks?
        │         ──yes──► T2 gpt-5.6-sol-xhigh
        │
        └─ otherwise ──► T1 (domain pick below)
```

Optional **cheap pre-pass**: if `risk=high` or thermo-lite would clearly flag ≥2 structural issues, do **not** stay on T0 — use T1+ (or T3 if allowlist). Do **not** launch a second parallel reviewer “for safety.”

### T0 — Lite

| Criterion | Rule |
|-----------|------|
| Scope | `prod_loc == 0` — only docs, product copy, `SKILL.md`, examples |
| Model | Inline Grok (short FR/DoD checklist) **or** `Task` with `gpt-5.6-terra-medium` |
| Still required | Persist a short review file; run C.7 if any caveats; Ready for Phase D rules unchanged |

### T1 — Standard

| Criterion | Rule |
|-----------|------|
| Size | `files ≤ 10` **and** `effective_loc ≤ 300`; not T0/T2/T3 |
| Domain pick | **Opus** when diff is typed APIs, auth contracts, module boundaries. **GPT** when broad UI/consistency or docs-adjacent. Default if unsure: Opus for `src/lib` + API routes, GPT for pure UI polish |
| Risk | `risk=med` still T1 unless T3 allowlist matches |

### T2 — Elevated (any one; and no T3)

| Criterion | Threshold |
|-----------|-----------|
| Changed files | **> 10** |
| Effective lines | **`effective_loc > 300`** |
| Broad scope | ≥ 2 parent tasks from the plan in the same diff |

Model: always `gpt-5.6-sol-xhigh`.

### T3 — Critical (allowlist — any **one** path/touch → Fable)

Trigger **only** when the diff **modifies** (not merely mentions) an allowlisted surface. “Feels security-related” without allowlist touch → **T1/T2 + threat checklist**, not automatic Fable.

| Allowlist | Paths / signals |
|-----------|-----------------|
| Auth / OAuth / session | `src/auth.ts`, auth callbacks, protected middleware, session cookies |
| Secrets / credential writers | code that persists API keys, tokens, or writes secrets |
| Rate-limit / security middleware | production bypasses, Upstash/rate-limit guards |
| ASAP token / JWT proxy | playground/ASAP session or token routes |
| Critical persistence | workflow/versions/runs stores when the sprint touches dual-store / restore integrity |
| Human override | user explicitly asks for Fable |

### Domain routing (T1/T2 quick reference)

| Dominant domain | Prefer |
|-----------------|--------|
| `auth`, typed public APIs, `lib` contracts | Opus (T1) or Fable (T3) |
| Large multi-file / cross-feature consistency | GPT T2 |
| `app-ui`, docs | GPT T1 or T0 |
| Allowlist surfaces | Fable T3 |

### Reviewer prompt budget (token efficiency)

Pass **only**:

1. Scorecard + chosen tier/slug
2. `git diff <base>...HEAD` for touched paths (or patch files)
3. PRD FR rows **in this wave** + DoD bullets that apply
4. Named contract excerpts if T3 or boundary-touching

**Do not** paste the full PRD, full task plan, chat history, or “explore the repo.” Ask for a **short structured** verdict (FR table + blockers/caveats tagged `in-scope` \| `defer:WaveX` \| `nice-to-have`); the Grok orchestrator writes the durable review file.

### Re-review after C.7

| C.7 fix shape | Re-review |
|---------------|-----------|
| Trivial / nits only | **Skip** — note “feedback addressed; no re-review (trivial)” |
| Material but **tests-only** | **T1** or skip if gates + focused Vitest prove the caveat |
| Material **prod** on non-allowlist | **Same tier as original** (new `-r{K}` file) |
| Material **prod** on T3 allowlist | **T3** again |

### Anti-patterns

- Using Fable because the feature “sounds security-adjacent” without allowlist touch
- Elevating to T2 on raw line count dominated by `tests/` / `e2e/`
- Extra High / dual reviewers / full thermo-nuclear on every wave
- Reviewer implementing or committing
- Skipping the scorecard
- Replacing Grok as the base implementation model

---

## Flow overview

```text
Phase 0  Bootstrap      → load PRD, HANDOFF (if relevant), task plan + Delivery
Phase A  Planning       → dependency graph + execution plan (serial and/or parallel) → LGTM
Phase B  Execution      → orchestrator dispatches Grok arms (sequential or parallel as planned)
Phase C  Final review   → integrate, pnpm check, scorecard, /code-review (T0|T1|T2|T3)
                          → Phase 6 / C.7: Grok applies caveats/nits (Defer/Decline only w/ reason)
                          → Ready for Phase D only when Open remaining = none
                          → checkpoint Ready for Phase D; STOP — do not deliver yet
Phase D  Delivery       → atomic commits + open PR  **only when the user explicitly asks**
                          → respect task-plan Delivery mode (standalone | integration-train)
Phase E  Next           → retro / index update; only then next PRD/tasks
```

**Commit / PR policy (hard gate):**

| Action | When allowed |
|--------|----------------|
| Commit | **Only** after Phase C is **Approved**, **C.7 is complete**, **and** the user explicitly asks to commit (or “deliver”, “open the PR”, “ship Wave N”) |
| Push / `gh pr create` | **Only** when the user explicitly asks — and only if Delivery mode allows that PR shape |
| During Phase B | **Never** commit, push, or open a PR |

An Approved `/code-review` is **not** permission to deliver. After Phase C **including C.7**, present the **Ready for Phase D** checkpoint and **wait**.

---

## Phase 0 — Bootstrap (required)

Before planning or coding:

1. Read [HANDOFF.md](../dev-planning/HANDOFF.md) when the initiative is part of an active train or the user points at it; otherwise start from [product-specs/README.md](../product-specs/README.md).
2. Read the **active PRD** in full — especially functional requirements and DoD / success criteria.
3. Read the **entire task plan** — parent tasks, sub-tasks, **Depends on**, **Enables**, **Acceptance criteria**, **Verify**, **Relevant Files**, and **Delivery**.
4. Record **Delivery mode** from the task plan (`standalone` \| `integration-train` + branch + PR base). If missing: default `standalone` and **ask once** before Phase D (or during Phase A if branch choice affects planning).
5. If the task plan is missing or still phase 1 only (parent tasks without sub-tasks), run **`/generate-tasks`** and **stop** until LGTM + phase 2 is complete.

**Expected output:** scope summary, DoD, Delivery mode, pending sub-tasks (`[ ]`), and risks.

---

## Phase A — Planning (orchestrator: Grok 4.5 High)

The orchestrator must **load the full task plan** and produce an **execution plan** before dispatching arms.

### A.1 Build the dependency graph

For each parent task and sub-task, extract:

- **Depends on** / **Enables**
- **File** write targets (same file → must not run concurrent writers)
- TDD order suggested in **Notes** (failing test before implementation)

Group work into **waves** and, inside each wave, into **steps**:

- **Serial step:** one arm — use when Depends-on, shared files, or TDD red→green require order.
- **Parallel step:** two or more arms in one message — only when domains are independent.

**Default bias:** serialize for correctness. Parallelize when it clearly saves wall-clock **and** does not risk merge conflicts.

| Prefer sequential | Prefer parallel |
|-------------------|-----------------|
| Same target file | Disjoint files / packages |
| Unsatisfied Depends-on / Enables chain | Independent domains after shared deps are `[x]` |
| Failing test must land before impl of the same unit | Read-only exploration alongside unrelated writes |
| Unsure | — serialize |

### A.2 Execution plan (required format)

```markdown
## Execution plan — [initiative / sprint]

**PRD:** … | **Tasks:** .cursor/dev-planning/tasks/…
**Delivery:** standalone | integration-train — branch `…` — PR base `…`
**Pending sub-tasks:** N
**Planned waves:** W

### Wave 1
| Step | Mode | Agent(s) | Sub-task | Files | Verify |
|------|------|----------|----------|-------|--------|
| 1a | serial | A1 | 2.1 | tests/… | vitest fails (red) |
| 1b | serial | A2 | 2.2 | src/… | vitest green |
| 1c | parallel (optional) | A3 ∥ A4 | … | disjoint paths | … |

**Why serial / why parallel:** …
**Risks:** …
**Post-step / post-wave gate:** pnpm run check
```

### A.3 LGTM gate

Present the plan and **wait for explicit LGTM** from the user before Phase B.

Exception: the user already said *"LGTM — run autonomously"* or invoked `/development` with an explicit PRD and task plan asking for full execution.

---

## Phase B — Orchestrated execution (sub-agents: Grok 4.5 High)

After LGTM, the orchestrator runs the plan **step by step**.

### B.1 Dispatch arms

For each step:

1. Craft a **self-contained** `Task` prompt (arms must not rely on this chat’s history).
2. Always pass `model="cursor-grok-4.5-high"` — never omit; never use `composer-2.5` / `*-fast`.
3. **Serial step:** one `Task`; wait; integrate; then next.
4. **Parallel step:** only if the plan marked it parallel — launch those `Task` calls in a **single message**; wait for all; then integrate together.

```text
Task(
  subagent_type="generalPurpose",
  model="cursor-grok-4.5-high",
  description="Sprint-2 task 1.1 add dependency",
  prompt="…"  # self-contained: paths, sub-task, Verify, constraints
)
```

**Sub-agent prompt** (required):

1. Exact sub-task (copy **What**, **Why**, **Pattern**, **Verify** from the task plan)
2. File paths and relevant rules/skills (FE / security when UI or auth)
3. TDD: failing test → implement → green when the sub-task is functional
4. Constraints: do not touch files outside scope; do not commit
5. Output: summary + list of changed files + **Verify** result (keep the return short)

Suggested `subagent_type`:

| Type | When |
|------|------|
| `generalPurpose` | TDD implementation of a sub-task |
| `explore` | Broad read, `readonly: true` |
| `shell` | `pnpm` gate / test commands |

### B.2 Per-step / per-wave integration

When arm(s) return:

1. Read each summary; resolve conflicts (`git diff` on overlapping paths). Prefer re-dispatch a focused arm over silent merge guesses.
2. Run the **canonical gate** when `src/`, `tests/`, or `e2e/` changed (at least at wave end):

```bash
pnpm run check
```

Optionally, when DoD/task Verify requires it:

```bash
pnpm run test:e2e
```

3. Mark sub-tasks `[x]` in the task plan; mark parent `[x]` when all children are `[x]`.
4. Update the **Relevant Files** section in the task plan.
5. If a step failed: fix (inline or re-dispatch) — do **not** advance while dependencies are broken.

Repeat until **all** in-scope sub-tasks are `[x]` and the DoD slice for this session is met.

### B.3 Checkpoints (report, do not block)

After each wave (and after large serial clusters), report to the user:

```markdown
## Checkpoint — [initiative] / Wave N

**Done:** 1.1, 1.2, 1.3 [x]
**Mode used:** serial (1a→1b) / parallel (1c: A3∥A4)
**Gate:** pnpm check ✓
**Next step:** …
**Blockers:** none
```

---

## Phase C — Final review (before commits)

Only when the task plan scope for this session is `[x]` and the relevant DoD has been verified:

1. **Global integration** — `git status` / `git diff`; ensure no conflicts and no AI slop ([slop.md](./slop.md) if needed).
2. **Final quality gate** — `pnpm run check` (and e2e if required); evidence required.
3. **Choose reviewer tier** — fill the **review scorecard**, then apply **T3 > T2 > T1 > T0**.
4. **`/code-review` via sub-agent** — self-contained prompt: scorecard, chosen tier/slug, **minimal** diff + wave FRs ([code-review.md](./code-review.md)). Reviewer is **readonly** regarding commits. **Require thermo-lite** (TL-1..TL-4). Optional full thermo-nuclear only on user request, release closeout, or ≥2 thermo-lite hits.
5. **Persist the review** — write under `.cursor/dev-planning/code-review/` (include scorecard); update task plan **Reviews**. Do not overwrite prior attempts (use `-r{K}`).
6. **Blocker fixes** — **Grok 4.5 High** fixes **all** blockers; re-run gates until **Approved** or **Approved with caveats**.
7. **C.7 — Review feedback resolution** (required before Ready for Phase D) — see below.

Do **not** commit, push, or open a PR before an **Approved** verdict **and** C.7 complete — and do **not** treat Approved as a green light to deliver. After C.7, report the **Ready for Phase D** checkpoint and **stop**.

### C.7 — Review feedback resolution (autonomous, Grok 4.5)

After **Approved** or **Approved with caveats**, the **Grok 4.5** orchestrator addresses review feedback **without waiting for the user to ask**.

**Anti-pattern (forbidden):** paste the reviewer’s Caveats under “Code review findings”, mark Ready for Phase D, and stop.

**Classify every item** in Blockers + Caveats / Nits / nice-to-haves:

| Class | Criterion | Action |
|-------|-----------|--------|
| **Must-fix now** | Residual blocker, or caveat/nit **in this wave’s scope** | Apply now |
| **Should-fix now** | Nit / nice-to-have on files already in the diff; **untagged** caveats | Apply now (**default**) |
| **Defer** | Explicit “carry to Wave X”, out-of-scope, or depends on a future task | Record; **do not** implement |
| **Decline** | Disagree with evidence | Justify in the checkpoint; do not apply |

**Loop:**

1. Read the persisted review.
2. Classify each item; apply Must-fix + Should-fix as Grok 4.5 High — **no commit**.
3. Re-run `pnpm run check`.
4. **Re-review** only if the fix diff is **material**; else note “feedback addressed; no re-review (trivial)”.
5. Update the review trail: **applied** / **deferred** / **declined**.

**Exit criteria for C.7:** zero open Must-fix / Should-fix items. Only then present Ready for Phase D.

### Ready for Phase D checkpoint (required)

```markdown
## Checkpoint — Phase C complete / ready for Phase D

**Verdict:** Approved | Approved with caveats
**Review file:** .cursor/dev-planning/code-review/…
**Tier / reviewer:** … → **Base / C.7 by:** Grok 4.5 High
**Delivery (from task plan):** standalone | integration-train — branch `…` — PR base `…`
**Scorecard:** prod_loc=… effective_loc=… tier reason=…

### Code review findings (as reported by reviewer — pre-C.7)
- **Blockers:** none | (list)
- **Caveats / nits / nice-to-haves:** (one line each, or "none")

### Feedback resolution (C.7 — Grok 4.5; required)
- **Applied:** …
- **Deferred:** …
- **Declined:** …
- **Open remaining:** none

**Gate after C.7:** pnpm check ✓
**Re-review:** skipped (trivial) | Approved (`…-r{K}.md`)

**Next:** wait for explicit user request to commit / open PR (Phase D)
```

Silence after this checkpoint means: **stay waiting**.

---

## Phase D — Delivery (commits + PR) — user-gated

**Enter only when the user explicitly asks** to commit, push, open a PR, or “deliver” / “ship” — **and** Ready for Phase D (including C.7) has been presented.

Follow the task plan **Delivery** section:

### Mode `standalone`

1. **Branch** — use the branch named in the plan (create if needed).
2. **Commits** — atomic Conventional Commits in English; one logical change per commit. Do **not** commit `.cursor/` (gitignored local workflow).
3. **Push** + **`gh pr create`** — only if the user asked for a PR (not merely “commit”). Base = plan **PR base** (usually `main`). Body: Summary + Test plan; optional one-line review verdict + C.7 note.

### Mode `integration-train`

1. **Branch** — work on the **integration branch** named in the plan (e.g. `integration/asap-runtime-s2-s3`). Optional short-lived `wip/*` only if it merges back into that integration branch.
2. **Commits** — atomic Conventional Commits on the integration branch. Do **not** open a per-sprint PR to `main`.
3. **Train PR** — open **one** draft PR `integration/…` → `main` early (if missing) when the user asks to open/update the train PR. Later sprints **push to the same head** so that PR accumulates the full train. Merge only when HANDOFF exit criteria pass **and** the user explicitly asks to merge/ready the PR.

If the user asks only to **commit**, do not push or open a PR. If Delivery is missing at this point, ask once before acting.

---

## Phase E — Next initiative

**Only after** Phase D completed as requested:

1. **Retro** — capture learnings in the PRD, roadmap, or next sprint notes (risks, test mapping, implementation notes) with evidence from this delivery.
2. Identify the next PRD/sprint via [product-specs/README.md](../product-specs/README.md) / HANDOFF.
3. If the task plan is missing: **`/generate-tasks`** (phase 1 → LGTM → phase 2).
4. Start a new **`/development`** session for the next unit of work.
5. Do **not** mix two unrelated initiatives on the same branch/PR **unless** Delivery is `integration-train` and the plan lists those packages as part of the same train.

---

## Task-plan maintenance

During Phases B and C, the orchestrator must:

1. Mark each completed sub-task `[x]`; mark parent when all children are `[x]`.
2. Keep **Relevant Files** updated.
3. Add sub-tasks discovered during execution, with LGTM if they change PRD scope.
4. After each `/code-review`, maintain a **Reviews** section (newest first) linking the review file under `../code-review/`. After **C.7**, note applied / deferred / declined.

---

## Orchestrator agent instructions

1. **Always** start with Phase 0 — never code without reading the full PRD + task plan + Delivery.
2. **Plan** (Phase A) with **Grok 4.5 High** — serial and/or parallel steps; never assume “maximize parallel.”
3. **Delegate** implementation to **Grok 4.5 High** arms via `Task`. Never Composer or *fast* variants for implementation.
4. Do **not** commit during Phase B.
5. **Review (Phase C):** scorecard → T0–T3 second opinion → **thermo-lite** → persist under `dev-planning/code-review/` → **C.7**.
6. **After Approved / Approved with caveats, run C.7** — do not present Ready for Phase D with open caveats.
7. Do **not** declare done without `/code-review` Approved (or caveats after C.7), DoD verified with evidence, and Ready for Phase D checkpoint.
8. Do **not** commit/push/PR unless the user explicitly asked — and respect Delivery mode.
9. When unsure about parallelism: **serialize**.

---

## References

- [HANDOFF.md](../dev-planning/HANDOFF.md) — current train / git strategy when applicable
- [product-specs/README.md](../product-specs/README.md) — PRD index
- [generate-tasks.md](./generate-tasks.md) — create task plan (+ Delivery)
- [code-review.md](./code-review.md) — review before delivery (thermo-lite TL-1..TL-4)
- [slop.md](./slop.md) — remove AI slop from the diff
- [frontend-development](../skills/frontend-development/SKILL.md) · [security-review](../skills/security-review/SKILL.md) · [code-quality-review](../skills/code-quality-review/SKILL.md) · [git-commits](../skills/git-commits/SKILL.md)
- Rules: `frontend-best-practices.mdc`, `security-standards.mdc`, `testing-fe-standards.mdc`, `architecture-principles.mdc`
- Thermo-nuclear skill (opt-in deep pass): Cursor team-kit `thermo-nuclear-code-quality-review`
