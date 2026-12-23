# Task plan template

Use this structure for `.cursor/dev-planning/tasks/` (single file or per-sprint under an initiative folder).

```markdown
# Tasks: [PRD / sprint title]

> **PRD:** [.cursor/product-specs/prd-….md](…)
> **Status:** Queued | In progress | Done

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `standalone` \| `integration-train` |
| **Branch** | e.g. `feat/…` or `integration/…` |
| **PR base** | e.g. `main` (standalone) or N/A until train closeout |
| **Notes** | Optional: draft PR early, no sprint→main merges, etc. |

## Relevant Files

- `src/…` — why this file matters
- `tests/…` or `src/**/*.test.ts` — unit/component tests
- `e2e/…` — Playwright specs when DoD requires E2E

### Notes

- Prefer Vitest under `tests/` (or co-located `src/**/*.test.ts`).
- Gate: `pnpm run check`. E2E: `pnpm run test:e2e` only when acceptance criteria require it.

## Tasks

- [ ] 1.0 Parent Task Title
  - **Acceptance criteria:** …
  - [ ] 1.1 Sub-task
    - **File**: `path/to/file.ts` (create \| modify)
    - **What**: …
    - **Why**: …
    - **Pattern**: existing file to follow
    - **Verify**: `pnpm run test:run` / expected behavior
- [ ] 2.0 …
```

### Delivery modes

- **`standalone`:** feature branch → PR to `main` (or cited base) when the user requests delivery.
- **`integration-train`:** commits on the named integration branch (e.g. `integration/asap-runtime-s2-s3`). Open **one** draft PR head=integration → base=`main` for the whole train; later sprints **update that same PR**. Do **not** open per-sprint PRs to `main`. Merge only when HANDOFF / train exit criteria pass.
