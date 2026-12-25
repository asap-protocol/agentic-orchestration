---
name: Agent Builder
description: The visual system of Agent Builder, a workbench for agent workflows
colors:
  background: "oklch(1 0 0)"
  background-dark: "oklch(0.145 0 0)"
  card: "oklch(1 0 0)"
  card-dark: "oklch(0.175 0 0)"
  popover: "oklch(1 0 0)"
  popover-dark: "oklch(0.205 0 0)"
  foreground: "oklch(0.145 0 0)"
  foreground-dark: "oklch(0.985 0 0)"
  muted-foreground: "oklch(0.51 0 0)"
  muted-foreground-dark: "oklch(0.708 0 0)"
  border: "oklch(0.922 0 0)"
  border-dark: "oklch(1 0 0 / 9%)"
  primary: "oklch(0.52 0.19 275)"
  primary-dark: "oklch(0.55 0.2 278)"
  primary-text: "oklch(0.52 0.19 275)"
  primary-text-dark: "oklch(0.7 0.16 280)"
  destructive: "oklch(0.577 0.245 27.325)"
  destructive-dark: "oklch(0.55 0.2 27)"
  destructive-text: "oklch(0.51 0.205 27)"
  destructive-text-dark: "oklch(0.7 0.19 25)"
  success: "oklch(0.5 0.12 155)"
  success-dark: "oklch(0.76 0.15 155)"
  warning: "oklch(0.53 0.11 70)"
  warning-dark: "oklch(0.8 0.14 80)"
  info: "oklch(0.52 0.12 240)"
  info-dark: "oklch(0.74 0.12 240)"
  node-flow: "oklch(0.5 0 0)"
  node-flow-dark: "oklch(0.7 0 0)"
  node-agent: "oklch(0.52 0.19 275)"
  node-agent-dark: "oklch(0.7 0.16 280)"
  node-decision: "oklch(0.55 0.17 340)"
  node-decision-dark: "oklch(0.74 0.14 340)"
  node-external: "oklch(0.54 0.09 205)"
  node-external-dark: "oklch(0.77 0.1 205)"
typography:
  headline:
    fontFamily: "Geist, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.375
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Geist, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
  body:
    fontFamily: "Geist, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Geist, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
  mono:
    fontFamily: "Geist Mono, monospace"
    fontSize: "0.75rem"
rounded:
  md: "8px"
  lg: "10px"
  xl: "14px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    rounded: "{rounded.md}"
    height: "36px"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    padding: "24px"
  dialog:
    backgroundColor: "{colors.popover}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.xl}"
    padding: "24px"
---

# Design System: Agent Builder

This file is the source for each visual decision. The tokens are CSS variables in `src/app/globals.css`. If the two disagree, the change is not complete: correct both.

## Overview

**Creative North Star: "The Workbench"**

A workbench has the tools around it and the work in the center. The workflow is the work. The panels, menus and pages are the tools, and they stay quiet until the user needs them.

The screens are calm and dense. The base is neutral. Color appears for one of three reasons: the user can act, something is selected, or something changed. The app opens in the dark theme, and the light theme gets the same care.

The system rejects glass, glow, dot patterns behind cards, and motion that only decorates.

**Key Characteristics:**

- Neutral surfaces and one indigo.
- One meaning for each color.
- Depth from three surface levels, not from shadows.
- Short motion that shows a change of state.

## Colors

The palette is neutral gray, with one accent and a small set of colors that carry a meaning. In the frontmatter, a name that ends in `-dark` is the value of the same token in the dark theme.

### Primary

- **Indigo** (`--primary`): the fill of the main action, with white text. It means "you can act here" or "this is selected". It never means "completed" or "connected".
- **Indigo Text** (`--primary-text`): the same indigo for text and icons. The dark theme needs a lighter value for text than for a fill.

A user can change the accent on the settings page. Each accent sets the fill and the text together, and each one has a contrast of 4.5:1 or more with white text.

### Status

- **Success** (`--success`): completed, connected.
- **Warning** (`--warning`): simulated, needs attention, not saved.
- **Info** (`--info`): running.
- **Destructive** (`--destructive`, `--destructive-text`): failed, and actions that delete. The first is the fill with white text. The second is for text and icons.

### Nodes

Four families cover all node types. The icon names the exact type.

- **Flow** (`--node-flow`): start, end, frame. Structure.
- **Agent** (`--node-agent`): agent. A model works here.
- **Decision** (`--node-decision`): condition, guardrail, user approval. The run can go two ways.
- **External** (`--node-external`): MCP, file search. The run leaves the app.

The color appears on the icon and on the connection, never on the whole node. `src/components/builder/node-types.ts` gives each node type its family.

### Neutral

- **Background, Card, Popover**: the three surfaces. See Elevation & Depth.
- **Foreground** and **Muted Foreground**: the two text levels.
- **Border**: the only line color.
- **Logos of services** (`public/connectors`): one color, the color of the text. A brand color is not a token.

### Named Rules

**The One Meaning Rule.** A color has one meaning in all screens. If a new state needs a color, it uses the token with that meaning.

**The No Opacity Rule.** Text and borders use a token at full strength. A tint behind a status is 12% of its color, because 15% drops below 4.5:1 in the light theme.

**The Two Signals Rule.** Color is never the only signal. A status has an icon and a word.

## Typography

**Body Font:** Geist, with the system sans-serif as the fallback.
**Label and Mono Font:** Geist Mono, for ids, logs, code and JSON.

One family does all the work. The hierarchy comes from size and weight.

### Hierarchy

- **Headline** (700, 1.875rem, 1.375): the page title. One for each page.
- **Title** (600, 1rem): cards, dialogs and panels.
- **Body** (400, 0.875rem, 1.43): all other text. A paragraph is 65 to 75 characters wide at most.
- **Label** (500, 0.75rem): badges, captions and secondary data.

## Layout

An app page uses `PageFrame`: a column of 80rem at most, with the title and the description on the left and the main action on the right. The title, the description and the action are in the same place on each page. The setup guide and the login pages are not app pages.

A list that the user can filter has `FilterBar` above it: search on the left, filter on the right, then the number of results. The filter is in the URL, so a link opens the same view.

The builder fills the window. The canvas gets all the space that the panels do not use.

The breakpoints are the Tailwind defaults. Below 1024 px, the navigation is in a sheet that a menu button opens.

## Elevation & Depth

Depth comes from tone. Each level in the dark theme is lighter than the level below it. In the light theme the three surfaces are white, and the border separates them.

- **Background**: the page and the canvas.
- **Card**: cards, panels and nodes.
- **Popover**: menus, popovers and dialogs.

A resting surface has no shadow. A shadow is permitted on menus, dialogs and other layers above the page.

## Shapes

- 8 px (`rounded-md`): controls, for example buttons, inputs and badges.
- 10 px (`rounded-lg`): cards, panels, nodes and menus.
- 14 px (`rounded-xl`): dialogs.
- Full circle: avatars, status dots, connection handles and the round panel buttons of the builder.

A line is 1 px. Nothing has a thick colored edge on one side.

## Components

### Buttons

- **Shape:** 8 px corners, 36 px high. The small size is 32 px.
- **Primary:** indigo fill with white text. One for each view.
- **Secondary, Outline, Ghost:** neutral. They become darker or lighter on hover.
- **Destructive:** red fill with white text, only for an action that deletes.
- **Focus:** a 2 px ring in the `--ring` color.
- **Disabled:** 50% opacity. This is the only opacity that a control uses to show a state.

### Status badge

`StatusBadge` shows running, completed, failed, paused, connected, disconnected and simulated. Each one has an icon, a word and a 12% tint. Do not build a second one.

### Cards

- **Corner:** 10 px. **Background:** card. **Border:** 1 px. **Padding:** 24 px.
- A card is for an item that the user opens or acts on. A card never contains a card.

### Inputs

- **Style:** page background, 1 px border, 8 px corners. Text fields, selects and checkboxes look the same.
- **Focus:** the border and a 2 px ring in the `--ring` color.
- **Error:** red border, and the message below the field. The message says what to correct.

### Navigation

The rail is on the left. The current page has a neutral fill and stronger text.

### Nodes

A node is a card with an icon in its family color. The selected node has an indigo border. The interaction code of the builder stays in `src/components/builder/`, but its tokens, motion and states are the same as in the rest of the app.

### Motion

| Token             | Value                        | Use                           |
| ----------------- | ---------------------------- | ----------------------------- |
| `--duration-fast` | 120 ms                       | Hover, press, focus           |
| `--duration-base` | 180 ms                       | Menus, toasts, status changes |
| `--duration-slow` | 240 ms                       | Panels, dialogs               |
| `--ease-out`      | `cubic-bezier(0.2, 0, 0, 1)` | Everything that enters        |
| `--ease-in`       | `cubic-bezier(0.4, 0, 1, 1)` | Everything that leaves        |

Motion shows a change of state. A transition names its properties. Animate `transform` and `opacity`, because other properties make the browser do the layout again.

A workflow opens with no motion. Only a node or a connection that the user adds has it. If the user asks for less motion, nothing moves or grows. Fades and the spinner stay, because they show a change of state. The rules are at the end of `globals.css`.

### Touch

On a touch screen, each control has an area of 44 by 44 px or more. Use the `pointer-coarse:` variant, so the size with a mouse stays the same. If a larger control breaks the layout, make only its area larger, with `pointer-coarse:after:absolute` and a negative `after:-inset`.

## Do's and Don'ts

### Do:

- **Do** use a token for each color. `pnpm run check:design-system` finds the others.
- **Do** use `--primary-text` and `--destructive-text` for text and icons, and `--primary` and `--destructive` for fills.
- **Do** mark a simulated step with `StatusBadge`.
- **Do** compare each screen in both themes, at 1440 px and at 390 px.
- **Do** add each new dialog to `e2e/accessibility.spec.ts`, and each new page that is not in the menu.

### Don't:

- **Don't** put opacity on text or border tokens, for example `text-muted-foreground/70`.
- **Don't** use `transition-all` or a duration that is not a token.
- **Don't** use indigo for a status.
- **Don't** use `rounded-full` on buttons with text, badges or inputs.
- **Don't** add a gradient, a blur or a glow to a surface.
- **Don't** animate a title word by word.
