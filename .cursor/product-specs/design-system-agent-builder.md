# Agent Builder Design System

> **Status**: Active reference (shipped with design-system revamp — [#15](https://github.com/asap-protocol/agentic-orchestration/pull/15))  
> **Last Updated**: 2026-07-19  
> **Implementation roadmap**: [tasks-design-system-revamp-roadmap.md](../dev-planning/tasks/design-system-revamp/tasks-design-system-revamp-roadmap.md)  
> **Next product workstream**: [HANDOFF.md](../dev-planning/HANDOFF.md) → ASAP Runtime Integration  
> **Repo**: [asap-protocol/agentic-orchestration](https://github.com/asap-protocol/agentic-orchestration)

## 1. Origin & Philosophy

The source for the visual system is [`DESIGN.md`](../../DESIGN.md) in the root of the repository. It has the colors, type, spacing, surfaces, radii, motion and components. [`PRODUCT.md`](../../PRODUCT.md) has the users and the principles. This file keeps only what those two files do not have: the technology, the rules for touch screens, the login pages and the checks.

The visual system started as a copy of the "Clean Architect" theme of ASAP Protocol (v2.2.0).

## 2. Technology Stack

- **Framework**: Next.js 16 (App Router) and React 19.
- **Styling**: Tailwind CSS v4. The tokens are in `src/app/globals.css`.
- **UI components**: shadcn/ui, in `src/components/ui/`.
- **Animation**: CSS first. Use Framer Motion (`framer-motion`) for the movement that CSS cannot do.
- **3D**: Three.js (`three`) with React Three Fiber (`@react-three/fiber`), only for the login pages.
- **Icons**: `lucide-react`.
- **Class names**: `clsx` and `tailwind-merge`, through the `cn()` function.

## 3. Typography

See "Typography" in [`DESIGN.md`](../../DESIGN.md). `src/app/layout.tsx` loads Geist Sans and Geist Mono.

## 4. Color Palette

See "Colors" in [`DESIGN.md`](../../DESIGN.md). The connector cards use one token for each brand, for example `--connector-google`.

## 5. Spacing, Layout & Radii

See "Layout" and "Shapes" in [`DESIGN.md`](../../DESIGN.md).

### 5.1. Mobile Strategy

- **Hover effects**: put them in `@media (hover: hover)`, because a touch screen keeps the hover state after a tap.
- **Touch feedback**: use `active:scale-[0.98]` on the elements that the user presses.
- **Sidebar**: below the `lg` breakpoint (1024 px), a top bar has a menu button. The button opens the navigation in a `Sheet`.
- **Login inputs**: use `text-base` (16 px). With a smaller size, iOS zooms in when the input gets the focus.

## 6. Components

See "Components" in [`DESIGN.md`](../../DESIGN.md).

### 6.1. Empty and loading states

- **`EmptyState`**: an icon, a title, a description and an optional action, for a list with no items.
- **`Skeleton`**: a placeholder for content that loads.

### 6.2. Login pages

- `/login` and `/signup` have a WebGL background (React Three Fiber with a fragment shader).
- The canvas uses `frameloop="demand"` and a pixel ratio of 1 on phones. It stops when it is not on the screen.
- Without WebGL, the page keeps its plain background.

## 7. The Builder

The builder (`/builder`) uses the same tokens, motion and states as the rest of the app. The only difference is its interaction code: drag and drop, the canvas, the shortcuts and the history. That code stays in `src/components/builder/`.

- `src/components/builder/node-types.ts` has the name, the description, the icon and the color of each node type. Do not write them in a second file.
- `.animate-flow-dash` in `globals.css` moves the line of a connection during a run. Keep it, because it shows a state.

## 8. Checklist

`pnpm run check:design-system` finds most of these problems. Its rules are in `scripts/design-system/policy.json`.

1. [ ] No `shadow-lg` or `shadow-xl` on cards or containers. Shadows are for dialogs, menus and other layers above the page.
2. [ ] No `rounded-full` on badges, inputs or buttons with text.
3. [ ] No hex, `rgb()`, `rgba()` or Tailwind palette color (`text-zinc-500`). Use the tokens.
4. [ ] No opacity on text or border tokens (`text-muted-foreground/70`), and no `transition-all`.
5. [ ] No inline `<svg>` when `lucide-react` has the icon.
