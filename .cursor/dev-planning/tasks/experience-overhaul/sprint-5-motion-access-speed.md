# Sprint 5: Motion, access and speed

> **Status:** Done and in review (2026-12-25): [#68](https://github.com/asap-protocol/agentic-orchestration/pull/68) (weight), [#69](https://github.com/asap-protocol/agentic-orchestration/pull/69) (names and focus), [#70](https://github.com/asap-protocol/agentic-orchestration/pull/70) (canvas) and [#71](https://github.com/asap-protocol/agentic-orchestration/pull/71) (touch and docs). Each PR starts from the one before it. It also waits for the check by a person in the exit criteria. See [What changed from the plan](#what-changed-from-the-plan).
> **Findings:** A1 to A6 and V1 to V4 in [findings.md](./findings.md)
> **Goal:** the app works with a keyboard, a screen reader and less motion, and each movement has a reason.

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | Four stacked PRs |
| **Branch** | `integration/experience-access` is the last one |
| **PR base** | `main` |
| **Notes** | 1.0 adds one development package, `@axe-core/playwright`. |

## Motion plan

| Moment | Today | Change |
| ------ | ----- | ------ |
| Node icon on hover | 500 ms on all properties, grows by 10% | Done in Sprint 2 |
| Panel buttons on hover | Grow by 10% | Done in Sprint 2 |
| Side panels | Animate `width`, so the canvas is laid out again on each frame | Move with `transform`, `--duration-slow` |
| Node list | Each item enters one after the other, each time | Done in Sprint 2 |
| Page titles | Word by word | Done in Sprint 2 |
| New node on the canvas | Spring, on first load only | Keep the spring for a node that the user adds. No motion when a workflow opens |
| New connection | None | The line draws from source to target, `--duration-slow` |
| Run: active node | None | Spinner in the icon place. The line into the node moves (Sprint 3 task 4.0) |
| Run: step done | None | Check mark fades in, `--duration-base` |
| Run: log line | The list appears at once | Each line fades in when it arrives |
| Save state | None | "Saving" changes to "Saved" with a fade, `--duration-base` |
| Delete | Item disappears | Item fades out. The toast has "Undo" |

## Tasks

- [x] 1.0 Give each control a name, and test it
  - **Acceptance criteria:** axe finds no critical or serious problem on any page, in both themes, and with the dialogs open.
  - [x] 1.1 **File**: `e2e/accessibility.spec.ts` (create). Run axe on each page in both themes, and with the agent dialog, the connector dialog and the builder panels open. It fails today, so mark the known problems, and remove each mark with its repair.
  - [x] 1.2 Labels for the select fields: `create-agent-dialog.tsx`, `edit-agent-dialog.tsx`, `runs-history.tsx:169`, `settings-panel.tsx`.
  - [x] 1.3 `registry-content.tsx:56`: tabs with no content panel. Done in Sprint 2 with the filter bar.
  - [x] 1.4 `tools-library.tsx:103`: add `tabIndex={0}` and a label to the code block that scrolls.
  - [x] 1.5 Headings go from `h1` to `h2` with no gap on home, builder, connectors and runs. Add a "Skip to content" link in `src/app/layout.tsx`.

- [x] 2.0 Everything works with a keyboard
  - **Acceptance criteria:** a user can build a workflow, connect its nodes, run it and open the run details with no mouse.
  - [x] 2.1 Cards that open something become a `button` or a link: runs, MCP servers, versions, log steps.
  - [x] 2.2 Connect with the keyboard: "Connect to…" in the node menu opens a list of nodes. The "+" from Sprint 3 task 5.2 also works with Enter.
  - [x] 2.3 Names for nodes, for example "Agent, Classifier Agent, step 2 of 5".
  - [x] 2.4 Focus goes back to the button that opened the dialog. After Escape in "New Agent" it goes to the page body today.
  - [x] 2.5 Version history closes with Escape and gets the focus when it opens.
  - [x] 2.6 Shortcuts accept Ctrl on Windows and Linux. Ctrl+K does nothing today.

- [x] 3.0 Respect the setting for less motion
  - **Acceptance criteria:** with "reduce motion" on, nothing moves or grows. Fades stay. The spinner stays, because it carries information.
  - [x] 3.1 **File**: `src/components/theme-provider.tsx` (modify). Wrap the app in `<MotionConfig reducedMotion="user">`.
  - [x] 3.2 **File**: `src/app/globals.css` (modify). Under `prefers-reduced-motion: reduce`, stop the movement of connections and handles, and the hover lift. Show the active connection with a thicker line.
  - [x] 3.3 Apply the motion plan above.
  - **Verify**: an e2e test with `reducedMotion: "reduce"` finds no running animation in `document.getAnimations()`, except the spinner.

- [x] 4.0 Remove the weight that nobody sees
  - [x] 4.1 Sign-in background
    - **File**: `src/components/ui/canvas-bg.tsx`, `src/hooks/use-canvas-visibility.ts` (delete), `login-client.tsx`, `signup-client.tsx` (modify)
    - **What**: remove the WebGL layer, its two tests in `tests/components/`, and the packages `three` and `@react-three/fiber`. Update section 6.6 of the design system document. If the user prefers to keep it (decision 6 in the README), add `isolate` to the parent, and draw it in the theme color.
    - **Why**: the page loads 227 KB for a layer that is behind an opaque background. A solid red block in its place is not visible either (V1).
  - [x] 4.2 Registry background: delete `background-paths.tsx` and its test, and update section 6.3 of the design system document (V2). Done in Sprint 2.
  - [x] 4.3 Registry list: remove the blur from the cards. Show 24 agents, then more on demand. The page has 565 blurred elements today and uses 8% of the main thread with no user action (V3).
  - [x] 4.4 Remove `will-change` from cards at rest (`globals.css`, `.hover-lift`). Done in Sprint 2, which deleted `.hover-lift`.
  - [x] 4.5 Shared JavaScript: find what is in the 268 KB (gzip) that each page loads, also the 404 page. Then load `framer-motion` only where a page uses it (V4).
    - **Verify**: write the size of each page before and after in the PR.

- [x] 5.0 Touch
  - **Acceptance criteria:** on a touch screen, each control has an area of 44 by 44 px or more.
  - **File**: `src/components/ui/button.tsx`, `select.tsx`, `input.tsx` (modify). Sprint 2 deleted `switch.tsx` and `tabs.tsx`
  - **What**: with `@media (pointer: coarse)`, increase the height or the touch area. The size with a mouse stays the same.

## Exit criteria

- [ ] `e2e/accessibility.spec.ts` is green with no marked exceptions, and runs in CI. It is green on macOS and on Linux. CI runs it from #69 on.
- [ ] A person builds and runs a workflow with the keyboard only, and again with VoiceOver. `e2e/builder-keyboard.spec.ts` does the first part, but a test does not replace a person.
- [x] The app loads no code for a layer that a user cannot see.

## What changed from the plan

- 2.4 The dialogs give the focus back with one file, `src/lib/return-focus.ts`. It also works when a menu or another dialog opened the dialog.
- 2.6 Ctrl worked before this sprint. The dialog with the shortcuts says to use Ctrl in place of ⌘.
- 3.1 There is no `MotionConfig`, because the app does not use `framer-motion` now. CSS does all the motion, and the rules for less motion are in `globals.css`.
- 3.3 A new node fades in, with no spring. React Flow measures the handles when the node appears. While the node grows, that measure is wrong.
- 3.3 Only the canvas has "Undo" in the message after a delete. The other deletes ask before, and say that there is no undo.
- 4.5 The largest part that each page loaded with no need was `zod` (63 KB), only to check one variable in `src/lib/env.ts`. That check is now plain code.

This sprint also repaired three problems of the canvas:

- A move with the arrow keys was not saved. Many steps now save together, as one undo step.
- A drag of two selected nodes saved the place of one of them only.
- The "Commands" button did not react to the mouse, because the canvas was over it.

A move sends one request for each node. The limit of the server is 20 requests in 10 seconds, so a move of more than about 15 nodes can fail in part. One request for all nodes repairs that.

## Size of each page

JavaScript over the network (gzip), with an empty cache:

| Page | Before | After |
| ---- | ------ | ----- |
| `/` | 301 KB | 239 KB |
| `/agents` | 316 KB | 254 KB |
| `/runs` | 311 KB | 250 KB |
| `/connectors` | 308 KB | 246 KB |
| `/registry` | 304 KB | 243 KB |
| `/tools` | 304 KB | 243 KB |
| `/templates` | 306 KB | 245 KB |
| `/mcp` | 303 KB | 242 KB |
| `/settings` | 301 KB | 240 KB |
| `/setup` | 295 KB | 234 KB |
| `/builder` | 392 KB | 332 KB |
| 404 | 291 KB | 229 KB |
| `/login`, `/signup` | 559 KB | 230 KB |
