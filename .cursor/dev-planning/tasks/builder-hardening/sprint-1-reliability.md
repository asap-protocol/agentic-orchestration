# Sprint 1: Reliability of the builder

> **Workstream:** [Builder Hardening](./README.md)
> **Status:** Done (2026-12-27). Task 1.0 is on `main` in [#72](https://github.com/asap-protocol/agentic-orchestration/pull/72). The other tasks wait for their PRs.
> **Base:** `main` at `203ddac`
> **Goal:** each Undo takes back one change, a move of many nodes saves completely, and CI tests the Node version that production runs.

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | Stacked PRs, merged in order with merge commits |
| **Branch** | `integration/builder-reliability` is the last one |
| **PR base** | `main` for the first PR. Each other PR starts from the one before it |
| **Notes** | The PR of task 1.0 went to production before the others. ASAP Sprint 2 and task 8.0 of experience Sprint 3 stay out, because they wait for a real agent. |

| Order | Branch | Tasks |
| ----- | ------ | ----- |
| 1 | `fix/builder-undo-steps` | 2.0 |
| 2 | `feat/builder-batch-edits` | 3.1 and 3.2 |
| 3 | `fix/builder-keys-and-answers` | 3.3 |
| 4 | `ci/node-26` | 4.0 |
| 5 | `test/proxy-and-registry` | 5.1 |
| 6 | `integration/builder-reliability` | 6.0 |

## What the investigation found

All results come from tests against `main` at `170b23b`.

| Item | Result | Proof |
| ---- | ------ | ----- |
| Two quick changes become one Undo (#40) | Confirmed | Unit test fails |
| A move during a delete becomes one Undo with it | Confirmed | Unit test fails |
| Undo after a restore loses a change that was on its way (#43) | Confirmed | Unit test fails |
| A change during Undo brings back what Undo took away (#45) | Confirmed, with a different effect. The server keeps the correct graph, but the next Undo step is wrong | Unit test fails |
| A move of 25 nodes with a limit of 20 requests | Confirmed. 5 nodes keep the old place | Unit test fails |
| A delete of 25 nodes with a limit of 20 requests | Confirmed. 5 nodes stay. This case is new | Unit test fails |
| Node 26, which Vercel uses | The app works: lint, types, build and 204 browser tests pass. 3 unit tests of `settings-panel.test.tsx` fail | Full run with Node 26.15.1 |

### One cause for the four Undo problems

An Undo step is a copy of the workflow before a change. Before this sprint, each handler took that copy from the SWR cache at the action of the user. The cache got the new workflow only after the server answered and a second request read it. If the user acted again before that, the copy was too old, and it did not have the change before it.

`safeFetch` sent the requests one at a time, so the server always had the correct graph. Only the history was wrong.

PR #40 read the last saved workflow in place of the cache. That was not sufficient, because the second change can go to the server before the client reads the result of the first one. PR #43 and PR #45 each repaired one handler.

The repair is a queue of changes, not of requests:

1. A change waits for the change before it, and for the read that follows it.
2. The change gets the workflow that the server has at that moment. That workflow is its Undo step.
3. Undo, Redo, restore, "Save version", rename, export and delete use the same queue. The queue of `safeFetch` is not there any more.

While a change waits, the canvas shows its result on top of the saved workflow. If the change fails, the canvas goes back to the saved workflow.

## Relevant files

- `src/components/builder/workflow-edits.ts` (create): the queue of changes of a workflow
- `src/components/builder/hooks/use-builder-history.ts`: Undo, Redo and restore. It does not keep its own copy of the last saved workflow
- `src/components/builder/hooks/use-builder-graph-mutations.ts`, `use-builder-clipboard.ts`, `use-node-drafts.ts`: the handlers that took the copy from the cache
- `src/components/builder/builder-canvas.tsx`: 785 lines, and the limit is 800. New code goes into the files above
- `src/app/api/workflows/[id]/nodes/route.ts`, `src/app/api/workflows/[id]/delete-items/route.ts` (create), `src/lib/db/workflows.ts`: one request for many nodes
- `tests/components/builder-undo-steps.test.tsx` (create): the four Undo problems, with the real SWR cache
- `tests/api/workflow-items.test.ts` (create): the two routes for many nodes

## Tasks

- [x] 1.0 Validate the input of the connection test on the setup page
  - **Acceptance criteria:** the route validates its body, as the other routes do. A project of Supabase still passes the test.
  - **File**: `src/app/api/setup/test-connection/route.ts` (modify), `tests/api/setup-test-connection.test.ts` (create)
  - **Pattern**: `src/lib/mcp-client.ts`

- [x] 2.0 One Undo step for each change
  - **Acceptance criteria:** the four tests of `builder-undo-steps.test.tsx` pass. Undo stays disabled while a change waits. A run and a new version wait for all the changes before them.
  - [x] 2.1 Queue of changes, with the history hook and the graph handlers
    - **What**: a handler receives the saved workflow from the queue. It does not read the cache.
    - **Verify**: the tests for two quick changes, for a move during a delete and for a change during Undo.
  - [x] 2.2 Restore of a version
    - **What**: decide in the queue if the current graph already has a version. Before, that answer also came from the cache.
    - **Verify**: the test for the restore, and `e2e/builder-versions.spec.ts`.
  - [x] 2.3 Copy, paste, duplicate and the text of the properties panel
    - **Verify**: `tests/components/use-node-drafts.test.ts` and `e2e/builder-autosave.spec.ts`.
  - [x] 2.4 Problems that the review found
    - **What**: a second click on Restore made an empty Undo step. A move stayed on the canvas when the server did not answer. The Undo of a message could take back a change that came after it.
    - **Verify**: a test for each in `builder-undo-steps.test.tsx`. Each test failed before the repair.

- [x] 3.0 One request for many nodes
  - **Acceptance criteria:** a move of 25 nodes sends one request and saves all of them. A delete of 25 nodes does the same.
  - [x] 3.1 `PATCH /api/workflows/[id]/nodes` with the new places
    - **What**: validate the body with Zod and `parseBody`. The route changes only the places, so it keeps a change that the canvas does not show yet.
    - **Why**: this removes the `shortcut:` comment in `use-builder-graph-mutations.ts`.
  - [x] 3.2 `POST /api/workflows/[id]/delete-items` with the ids of nodes and connections
    - **Why**: the plan was a `DELETE` with a body. We found no proof that Vercel passes the body of a `DELETE` on, and copy and paste use `POST` already.
    - **What**: the routes that deleted one node or one connection are not there any more, because nothing calls them.
    - **Verify**: `builder-undo-steps.test.tsx` moves and deletes 25 nodes, and counts the requests. Before the repair, it counts 25.
  - [x] 3.3 Problems that the review found
    - **What**: a change got no Undo step when the body of its answer did not arrive. A delete or a new version did not have a move that the arrow keys made less than 400 ms before. A user who held the Delete key lost the message with Undo.
    - **Verify**: `builder-undo-steps.test.tsx`, `e2e/builder-keyboard.spec.ts` and `e2e/motion.spec.ts`. Each test failed before the repair.

- [x] 4.0 The same Node version in CI and in production
  - **Acceptance criteria:** CI, `engines` and Vercel use the same major version.
  - **What**: set `engines.node` to `26.x` and CI to 26. In Vitest, turn off the `localStorage` of Node with `execArgv: ["--no-experimental-webstorage"]`, because it hides the one of jsdom. Use Playwright 1.60 or newer, because [older versions cannot install their browser on Node 26](https://github.com/microsoft/playwright/issues/40724).
  - **Why**: production does not change, because it runs Node 26 already.

- [ ] 5.0 Close the 33 draft PRs of the `cursor/*` branches
  - **Acceptance criteria:** each PR is closed with its reason, and the tests that `main` does not have are on `main`.
  - [x] 5.1 Add the useful tests in one PR: `src/proxy.ts` (10% of the lines had a test), `src/lib/rate-limit-client-ip.ts` (had no test) and the revoked list of the registry with an HTTP error
  - [x] 5.2 Close the 20 PRs that need nothing from this sprint. See [Triage](#triage-of-the-draft-prs)
  - [ ] 5.3 Close the other 13 PRs when their replacement is on `main`

- [x] 6.0 Documents
  - [x] 6.1 `HANDOFF.md` and the README of the experience overhaul: Sprint 5 is on `main` (#68 to #71)
  - [x] 6.2 README of this workstream: this sprint is the current one, and ASAP Sprint 2 waits for a real agent
  - [x] 6.3 Delete `TEMP-test-coverage-prs-triage.md`, because the table below replaces it

## Triage of the draft PRs

The tests of each PR ran against `main`. For #41, #42, #44, #46 and #48, a new test repeats the bug, because their own tests use code that `main` does not have.

| PR | Result on `main` | Action |
| -- | ---------------- | ------ |
| #41, #44, #46, #48 | Repaired: `safeFetch` sends one request at a time, and each connection has its own route | Closed |
| #42 | Repaired: `use-node-drafts.ts` saves an Undo step | Closed |
| #47, #53 | Repaired: agents belong to a workspace, and each route asks for a session. The 4 tests of #47 pass | Closed |
| #49, #51 | Repaired: connections and MCP servers belong to a workspace | Closed |
| #50 | Repaired: its 5 tests pass | Closed |
| #54 | Its two commits cancel each other, so its diff is empty | Closed |
| #40, #43, #45 | Not repaired | Close when task 2.0 is on `main` |
| #52 | Task 1.0 replaces it | Close it, because #72 is on `main` |
| #16, #24 | The code changed, and `main` has 9 tests for the same file | Closed |
| #18, #19, #26 | Most of their tests are for code that `main` deleted | Closed |
| #28, #29 | The two are equal, and the tests of the API routes cover both cases | Closed |
| #30 | Conditions work in a new way, and `main` has 18 tests for the executor | Closed |
| #38 | Its 2 tests pass, but they test one line that passes a value on | Closed |
| #17, #20, #21, #22, #23, #25 | Useful tests for `src/proxy.ts`, with many copies | Close when task 5.1 is on `main` |
| #27, #37 | Useful tests for `rate-limit-client-ip.ts`, with many copies | Close when task 5.1 is on `main` |
| #36 | Useful: one case that `main` does not test | Close when task 5.1 is on `main` |

## Exit criteria

- [x] `pnpm run check` (441 unit tests), the build and the 206 browser tests pass, with Node 26
- [x] The 24 visual tests pass on Linux
- [x] No test for a confirmed problem is skipped
- [x] The documents say what is on `main`

## Not in this sprint

- ASAP Sprint 2, and an ASAP agent as a node
- Two people who edit the same workflow. The last one to save still wins
- Tests for the OAuth routes. No sign-in of a connector works yet, so the routes will change
