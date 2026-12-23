# Generating a Task List from a PRD

## Goal

To guide an AI assistant in creating a detailed, step-by-step task list in Markdown format based on an existing Product Requirements Document (PRD). The task list should guide a developer (or weaker AI model) through implementation.

## Output

- **Format:** Markdown (`.md`)
- **Location:** `.cursor/dev-planning/tasks/`
- **Filename:** `tasks-[prd-file-name].md` (e.g., `tasks-prd-user-profile-editing.md`)
- **Large initiatives:** folder per initiative (e.g. `asap-runtime-integration-agentic/`) with `README.md` + `sprint-*.md`
- **Template:** [task-template.md](../dev-planning/templates/task-template.md)

## Process

1.  **Receive PRD Reference:** The user points the AI to a specific PRD under `.cursor/product-specs/`.
2.  **Analyze PRD:** Read functional requirements, user stories, and DoD/success criteria.
3.  **Phase 1: Generate Parent Tasks:** Create the file and high-level parent tasks (~5). Include a **Delivery** section (see below). Present without sub-tasks. Ask for `LGTM` before Phase 2.
4.  **Wait for Confirmation:** Pause until the user responds with `LGTM`.
5.  **Phase 2: Generate Sub-Tasks:** Break down each parent with the detailed format. Add **Trigger/entry point**, **Enables**, and **Depends on** where relevant. Each parent gets its own **acceptance criteria**.
6.  **Identify Relevant Files:** List files to create/modify, including Vitest/Playwright paths.
7.  **Make dependencies explicit:** Integration points (API contract, query params, shared modules) stated in sub-tasks or notes.
8.  **Generate Final Output** and save under `.cursor/dev-planning/tasks/`.
9.  **Post-generation checklist:** Delivery filled; Trigger/Enables/Depends where needed; AC owned by the right task; Verify commands use `pnpm`.

## Delivery (required)

Every task plan must include a **Delivery** block (see template):

| Mode | Meaning |
|------|---------|
| `standalone` | Work on a feature branch; open PR to `main` (or cited base) only when the user requests Phase D /delivery |
| `integration-train` | Commits on the named integration branch; **one** draft PR head=integration → `main` for the whole train (later sprints update it); no per-sprint PR to `main`; merge when HANDOFF exit criteria pass |

If the user has not chosen a mode, ask once during Phase 1. Default suggestion: `standalone` unless HANDOFF or the PRD describes an integration train.

## Output Format

```markdown
## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `standalone` |
| **Branch** | `feat/example` |
| **PR base** | `main` |

## Relevant Files

- `src/app/…/route.ts` - Brief description.
- `tests/lib/….test.ts` - Unit tests.

### Notes

- Unit tests: `tests/` mirroring `src/`, or co-located `src/**/*.test.ts`.
- Gate: `pnpm run check`. E2E when needed: `pnpm run test:e2e`.

## Tasks

- [ ] 1.0 Parent Task Title
  - [ ] 1.1 [Sub-task description 1.1]
  - [ ] 1.2 [Sub-task description 1.2]
- [ ] 2.0 Parent Task Title
  - [ ] 2.1 [Sub-task description 2.1]
```

### Dependencies and integration (when applicable)

- **Trigger / entry point:** What invokes this work.
- **Enables:** What this unblocks.
- **Depends on:** What must already exist.

### Acceptance criteria

- Each parent task must have **acceptance criteria** specific to that task and **verifiable** (`pnpm` command, observable behaviour, or clear done condition).
- No acceptance criterion may describe another task's outcome.

## Detailed Sub-task Format

```markdown
- [ ] X.Y.Z [Action verb] [specific item]
  - **File**: `path/to/file.ts` (create new | modify existing)
  - **What**: [Detailed description]
  - **Why**: [Context]
  - **Pattern**: [Existing file to follow, e.g. `src/app/api/…/route.ts`]
  - **Verify**: [e.g. `pnpm run test:run -- tests/lib/foo.test.ts` or expected UI behaviour]
```

Optional **Integration** line when another task consumes this output.

### Example: Good vs Bad Sub-task

❌ **Bad** (too vague):

```markdown
- [ ] 1.1 Add chat API route
```

✅ **Good** (explicit):

```markdown
- [ ] 1.1 Add Zod-validated playground chat body schema
  - **File**: `src/lib/playground/chat-schema.ts` (create new)
  - **What**: Export `chatRequestSchema` with `mode: z.enum(["standard", "asap"])` and message array
  - **Why**: Shared validation for the chat route and unit tests
  - **Pattern**: Existing Zod schemas under `src/lib/`
  - **Verify**: `pnpm run test:run -- tests/lib/playground/chat-schema.test.ts` passes
```

## Interaction Model

Pause after parent tasks for `LGTM` before generating detailed sub-tasks.

## Related

- **Task Template**: [task-template.md](../dev-planning/templates/task-template.md)
- **PRD**: [create-prd.md](./create-prd.md)
- **Execution**: [development.md](./development.md)
