# Sprint 2: Design system foundation

> **Status:** On `main` since 2026-12-23, as PRs #57 and #58. The page and builder sprints use its result.
> **Findings:** D1 to D11, and A1 in [findings.md](./findings.md)
> **Goal:** one source for each design decision, and a check that keeps it that way.

## Delivery

| Field | Value |
| ----- | ----- |
| **Mode** | All tasks on one branch, one commit per change. The split into PRs comes after |
| **Branch** | `refactor/experience-s2` |
| **PR base** | `main` |
| **Notes** | 5.0 deletes about 3,700 lines. Ship it alone, because a reviewer reads it in a different way. |

## Design decisions of this sprint

The look stays: neutral surfaces, one indigo accent, Geist, dark by default. This sprint gives each color one meaning.

### Status colors

Contrast is text on the page background. The value on a 12% tint of the same color is 4.5:1 or more in each row.

| Token | Light | Dark | Contrast (light, dark) | Use |
| ----- | ----- | ---- | ---------------------- | --- |
| `--success` | `oklch(0.5 0.12 155)` | `oklch(0.76 0.15 155)` | 5.7, 9.8 | Completed, connected |
| `--warning` | `oklch(0.53 0.11 70)` | `oklch(0.8 0.14 80)` | 5.4, 10.5 | Simulated, needs attention, not saved |
| `--info` | `oklch(0.52 0.12 240)` | `oklch(0.74 0.12 240)` | 5.4, 8.7 | Running |

Failed and delete use `--destructive`, with the values in the next table. Indigo (`--primary`) means "you can act here" or "this is selected". It never means "completed" or "connected".

### Values to correct

One indigo cannot be a good background for white text and also a good text color on black. The dark theme needs two values. The same is true for red.

| Token | Theme | Today | New value | Contrast today | Contrast new |
| ----- | ----- | ----- | --------- | -------------- | ------------ |
| `--primary` (fill, with white text) | dark | `oklch(0.62 0.2 280)` | `oklch(0.55 0.2 278)` | 3.7 | 5.0 |
| `--primary-text` (text, icons, on a 15% tint) | dark | none | `oklch(0.7 0.16 280)` | 4.2 | 5.5 |
| `--destructive` (fill, with white text) | dark | `oklch(0.68 0.2 25)` | `oklch(0.55 0.2 27)` | 3.0 | 5.2 |
| `--destructive-text` (text, icons) | dark | none | `oklch(0.7 0.19 25)` | | 6.5 |
| `--muted-foreground` (on the sidebar) | light | `oklch(0.556 0 0)` | `oklch(0.51 0 0)` | 4.3 | 5.3 |

In the light theme, `--primary-text` has the value of its fill color. `--destructive-text` is `oklch(0.51 0.205 27)`, because the fill color gives 3.8:1 on its own tint.

### Node colors

Nine colors become four families. A user learns four meanings, and the icon names the exact type. The colors appear on the icon and on the connection, never on the whole node.

| Token | Node types | Meaning | Light | Dark |
| ----- | ---------- | ------- | ----- | ---- |
| `--node-flow` | start, end, frame | Structure | `oklch(0.5 0 0)` | `oklch(0.7 0 0)` |
| `--node-agent` | agent | A model works here | `oklch(0.52 0.19 275)` | `oklch(0.7 0.16 280)` |
| `--node-decision` | condition, guardrail, user-approval | The run can go two ways | `oklch(0.55 0.17 340)` | `oklch(0.74 0.14 340)` |
| `--node-external` | mcp, file-search, ASAP agent | The run leaves the app | `oklch(0.54 0.09 205)` | `oklch(0.77 0.1 205)` |

Every node color has 4.1:1 or more on its own 12% tint. Icons and lines need 3:1.

### Motion

| Token | Value | Use |
| ----- | ----- | --- |
| `--duration-fast` | 120 ms | Hover, press, focus |
| `--duration-base` | 180 ms | Menus, toasts, status changes |
| `--duration-slow` | 240 ms | Panels, dialogs |
| `--ease-out` | `cubic-bezier(0.2, 0, 0, 1)` | Everything that enters |
| `--ease-in` | `cubic-bezier(0.4, 0, 1, 1)` | Everything that leaves |

Only `transform` and `opacity` move. A transition names its properties, so `transition-all` is not permitted. Motion shows a change of state. It does not decorate.

### Surfaces and radii

- Three surfaces: `background` (page), `card` (panels and cards), `popover` (menus and dialogs). In the dark theme all three have the same value today. Set `--card` to `oklch(0.175 0 0)` and `--popover` to `oklch(0.205 0 0)`.
- Two text levels: `foreground` and `muted-foreground`. No opacity on text.
- One border: `border`. No opacity on borders.
- Radii: 8 px for controls, 10 px for cards and panels, 14 px for dialogs. Full only for avatars and status dots.

## Tasks

- [x] 1.0 Write the design record
  - **Acceptance criteria:** a new person or agent can find who the product is for, the principles and the tokens in two files.
  - [x] 1.1 Run `/impeccable init` for `PRODUCT.md` and `/impeccable document` for `DESIGN.md`. The user answers the questions.
  - [x] 1.2 Update `.cursor/product-specs/design-system-agent-builder.md`
    - **What**: point to `DESIGN.md` as the source. Replace section 7 "Protected Zones". The builder follows the same tokens, motion and states as the rest of the app. Its interaction code stays in `src/components/builder/`.
    - **Why**: section 7 forbids the changes that Sprint 3 needs.

- [x] 2.0 Add the tokens
  - **Acceptance criteria:** each status and node color comes from a token, in both themes.
  - [x] 2.1 **File**: `src/app/globals.css` (modify). Add the tables above to `:root`, `.dark` and `@theme inline`.
  - [x] 2.2 **File**: `src/components/ui/status-badge.tsx` (create). One component for running, completed, failed, paused, connected, disconnected and simulated. It has an icon and a word, so color is never the only signal.
  - [x] 2.3 Correct the five values above, and use `--primary-text` and `--destructive-text` for text and icons.
  - [x] 2.4 Repair the two patterns that nobody sees. Canvas dots: use `var(--border)` in `builder-canvas.tsx:638`. Home cards: replace `oklch(var(--foreground) / 0.04)` with `color-mix(in oklch, var(--foreground) 4%, transparent)` in `bento-grid.tsx:46`, or remove it.
    - **Result**: the dots of the canvas show. The pattern of the home cards is removed.
  - [x] 2.5 Replace the raw green, red, blue, emerald and rose classes in `runs-history.tsx`, `execution-monitor.tsx`, `setup-client.tsx`, `connector-card.tsx` and `mcp-manager.tsx`.

- [x] 3.0 One definition per node type
  - **Acceptance criteria:** the icon, name, description and color of a node type exist in one file.
  - **File**: `src/components/builder/node-types.ts` (create). Then modify `canvas-node.tsx`, `node-sidebar.tsx`, `node-properties-panel.tsx`, `builder-command-palette.tsx`, `use-builder-graph-mutations.ts`, `workflow-to-reactflow.ts`.
  - **What**: `NODE_TYPES: Record<NodeType, { label, description, icon, colorToken }>`. Delete the copies, `NODE_COLORS`, `NODE_COLORS_HEX`, and `NODE_ICONS` in `workflow-types.ts`.
  - **Verify**: `pnpm exec tsc --noEmit`. A new node type then gives a type error until it has an entry.

- [x] 4.0 One page frame and one filter bar
  - **Acceptance criteria:** the title, description and primary action are in the same place on all 8 app pages.
  - [x] 4.1 **File**: `src/components/page-header.tsx` (create). Title, one-line description, actions. Same width and padding on each page. No word-by-word title animation.
    - **Result**: the file is `src/components/page-frame.tsx`, because it holds the frame of the page and not only the header. `AnimatedText` and `background-paths.tsx` have no importer after this, so they are deleted.
  - [x] 4.2 **File**: `src/components/filter-bar.tsx` (create). Search on the left, filters on the right, number of results. It replaces the 4 patterns of tools, connectors, registry and templates. The filter state is in the URL.
    - **Result**: the category tabs are now a select. `/runs` uses the same bar.
  - [x] 4.3 Move the pages, two or three per PR.

- [x] 5.0 Delete unused primitives
  - **Result**: 32 files are deleted. The list is longer than D1, because `switch`, `tabs`, `toggle`, `tooltip` and `chart` lost their last importer.
  - **Acceptance criteria:** each file in `src/components/ui/` has an importer.
  - **What**: delete the unused files in finding D1. Keep `popover.tsx`, because Sprint 1 task 3.3 uses it. Then remove the npm packages that only those files used.
  - **Verify**: `pnpm run build`, and `pnpm run check`.

- [x] 6.0 Reduce the number of values
  - **Acceptance criteria:** no opacity on text or border tokens in feature code. No `transition-all`. No duration outside the tokens.
  - **What**: replace the values file by file, with the surface, radius and motion rules above. Set `--card` and `--popover` first, because they do the work that the opacity values do today.
  - **Pattern**: one PR per area: builder, pages, shared.

- [x] 7.0 Repair the accent picker
  - **Result**: the colors are Indigo (default), Blue, Violet and Emerald. Amber is gone because white text on it is not readable, and Red because it looks like an error. A browser that has a color from the old version goes back to indigo.
  - **File**: `src/components/settings-panel.tsx` (modify)
  - **What**: add indigo as "Default", which removes the stored value. Show the selected color with a check mark and `aria-pressed`. Set `--primary` and `--primary-text` together. Offer only colors that pass 4.5:1 with `--primary-foreground` in both themes. Four of the five colors fail today.

- [x] 8.0 Make the checks catch this
  - [x] 8.1 **File**: `scripts/design-system/policy.json` (modify). Add the full Tailwind palette, `text-white`, `bg-black`, the `from-`, `via-` and `to-` prefixes, `transition-all`, `rgba(`, and opacity on `text-` and `border-` tokens. Then change `check.mjs` to read a class list that goes over more than one line, because it misses those today.
    - **Result**: the old check passes on the code from before the sprint. The new check finds 272 problems in the same code, and 0 now.
  - [x] 8.2 **File**: `e2e/design-system-vrt.spec.ts` (modify). Set the theme with the `agent-builder-theme` key of `localStorage`. The test uses `emulateMedia` today, but the app starts in dark, so the "light" images are dark (D9). Commit the baseline images from the CI container.
    - **Result**: 7 pages in 2 themes, with fixed data and a fixed time. The images come from the Playwright container on ARM, because its browser does not start under x86 emulation on this Mac. GitHub runs on x86 and accepts the images. The tests cover the `⌘K` hint with a mask, because each machine draws `⌘` with a different system font. A comment in the file has the command that makes them again.
  - [x] 8.3 **File**: `.github/workflows/ci.yml` (modify). Run both.
    - **Result**: both run on GitHub and pass (PR #58, 102 browser tests). If a visual test fails, the run keeps the Playwright report with the two images.

### Added during the sprint

- [x] The content security policy blocked the script of `next-themes`, so each dark page showed in light first. `src/app/layout.tsx` now gives the nonce to `ThemeProvider`, and `e2e/settings.spec.ts` has a test.

## Exit criteria

- [x] `pnpm run check:design-system` is green with the new rules.
- [x] The light and dark images are different, and both are in CI.
- [ ] A person compares each page with the images from before the sprint and accepts the changes.
