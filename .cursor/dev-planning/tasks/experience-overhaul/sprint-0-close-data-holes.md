# Sprint 0: Close the data holes

> **Status:** Done. Merged to `main` in PR #55, 2026-12-22.
> **Findings:** S1 to S4 in [findings.md](./findings.md)

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | `standalone` |
| **Branch** | `fix/agent-route-auth`, then one branch per parent task |
| **PR base** | `main` |
| **Notes** | 1.0 is a hotfix with 2 files. Ship it alone. Run the `security-review` skill on every PR in this sprint. |

## Relevant Files

- `src/app/api/agents/route.ts`, `src/app/api/agents/[id]/route.ts`: the agent routes
- `src/app/api/connections/**`, `src/app/api/oauth/callback/route.ts`, `src/app/api/oauth/refresh/route.ts`: the connection routes
- `src/lib/db/agents.ts`: a database layer for agents that no route uses today
- `src/lib/api/with-workspace.ts`: the helper that gives the workspace of the user or a 401
- `scripts/001_create_schema.sql`: already has the tables `agents`, `connections` and `mcp_servers`

## Tasks

- [x] 1.0 Require a session on `/api/agents/[id]`
  - **Acceptance criteria:** `GET`, `PATCH` and `DELETE` without a session return 401 and change nothing.
  - [x] 1.1 Write the failing test
    - **File**: `tests/api/agents-id.test.ts` (create)
    - **What**: call the three handlers with `auth()` mocked to return `null`, and expect 401.
    - **Why**: on a production build, all three answered 200 to a request with no session (S1).
    - **Pattern**: `tests/api/workflows.test.ts`
    - **Verify**: the test fails before 1.2 and passes after it.
  - [x] 1.2 Add the session guard
    - **File**: `src/app/api/agents/[id]/route.ts` (modify)
    - **What**: copy the two guard lines from `src/app/api/agents/route.ts`.
    - **Verify**: `pnpm run test:run`

- [x] 2.0 Store agents in the database, one set per workspace
  - **Acceptance criteria:** user A cannot read, change or delete an agent of user B. An agent is still there after a server restart.
  - [x] 2.1 Map the columns
    - **File**: `src/lib/db/agents.ts` (modify)
    - **What**: map `system_prompt`, `created_at` and `updated_at` to the `Agent` type. Today the file casts the row, so `systemPrompt` is `undefined`. Add `workspaceId` to `getAgent`, `updateAgent` and `deleteAgent`, and filter by it. Without Supabase, throw in production.
    - **Pattern**: `src/lib/db/workflow-mapper.ts` and the production rule in `src/lib/version-store.ts`
  - [x] 2.2 Use it in the routes
    - **File**: `src/app/api/agents/route.ts`, `src/app/api/agents/[id]/route.ts` (modify)
    - **What**: replace `store` with `withWorkspace()` and the functions from 2.1. Validate the body with Zod. `PATCH` accepts only the known fields.
    - **Why**: `src/lib/store.ts` is one `Map` in memory for all users (S2).
  - [x] 2.3 Remove the agent part of `src/lib/store.ts`
    - **What**: keep only what `/api/tools` and the playground route still use. Move the two sample agents to the seed for a new workspace.
    - **Verify**: `rg "store\.(get|create|update|delete)Agent" src` finds nothing.

- [x] 3.0 Keep connection secrets on the server, one set per workspace
  - **Acceptance criteria:** no response of `/api/connections` contains a key or a token. A user sees only the connections of their workspace.
  - [x] 3.1 Write the failing test
    - **File**: `tests/api/connections.test.ts` (create)
    - **What**: create a connection with `apiKey: "secret"`, read the list, and expect that the response text does not contain `secret`.
  - [x] 3.2 Move connections to the `connections` table
    - **File**: `src/lib/db/connections.ts` (create), the connection and OAuth routes (modify)
    - **What**: filter by workspace. Encrypt `config` before the write. Return id, name, connector, status and dates only.
    - **Why**: `GET /api/connections` returns the full `config`, which holds the API keys that users typed, from a list that all users share (S3).
    - **Pattern**: the signed cookie code in `src/lib/oauth-manager.ts` for the use of the secret
  - [x] 3.3 Derive the connector status
    - **File**: `src/app/api/connectors/route.ts` (modify)
    - **What**: compute "connected" from the connections of the workspace. Today one user who connects Slack makes Slack look connected for all users.
  - [x] 3.4 Ask people to reconnect
    - **What**: old connections lived in memory, so there is nothing to migrate. The OAuth sign-in was a mock and never received a real token, so there is no token to revoke. A user who typed an API key in production must replace that key at its provider, because every signed-in user could read it.

- [x] 4.0 Stop the false "connected" answers
  - **Acceptance criteria:** an address that does not exist gives an error, not a connected server.
  - [x] 4.1 MCP servers
    - **File**: `src/lib/mcp-client.ts`, `src/app/api/mcp/servers/route.ts` (modify)
    - **What**: call the server and list its tools. If the call fails, return 400 with the reason. Accept only `https` URLs in production, and reject private network addresses.
    - **Why**: `http://does-not-exist.invalid/mcp` returned "connected" with three capabilities (S4). The tool list is invented from the server name.
  - [x] 4.2 Connection test
    - **File**: `src/app/api/connections/[id]/test/route.ts` (delete), `testConnection` in `src/lib/connector-store.ts` (delete)
    - **Why**: the result is `Math.random()`, and no screen calls the route.

## What changed from the plan

- The database had no user for a GitHub account, so row level security matched nobody. The branch adds a stable user id, a signed token for Supabase, and the creation of the user on the first visit.
- Sprint 0 and Sprint 1 are on one branch, with one commit per task, because the user asked for it.
- A new workspace starts without sample agents. The two samples exist only in local runs without Supabase.

## Before the merge

1. In the Vercel project, set `SUPABASE_JWT_SECRET` and `SUPABASE_SERVICE_ROLE_KEY`. Without them, every API route answers 500.
2. Keep `AUTH_SECRET` as it is. It encrypts the saved API keys, and a new value makes them unreadable.
3. Tell the users that they must sign in again once, and that data from the old shared workspace does not show any more.

## Exit criteria

- [x] The three tests from 1.1, 3.1 and 4.1 pass in CI.
- [ ] Two real accounts on a preview deployment do not see the agents or connections of each other. Done with two accounts on a local Supabase, not on a preview yet.
- [x] `pnpm run check` is green.
