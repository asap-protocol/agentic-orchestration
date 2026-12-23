---
name: frontend-development
description: Applies Next.js App Router, React, TypeScript (strict), Tailwind CSS v4, Shadcn/Radix via src/components/ui, Lucide icons, and RSC-first patterns for this repo. Use when creating or editing UI, pages, layouts, routes, loading or error UI, feature components, hooks, className and Tailwind styling, forms, Server Actions, Zod validation on the client/server boundary, client-only directives, data fetching in Server Components, URL/search state, modals, tables, dashboards, navigation, accessibility, or the “Clean Architect” minimal dark aesthetic. Trigger when the task touches src/app, src/components, src/hooks, src/lib for presentation, or when the user mentions frontend, UI, interface, página, componente, Next.js, React, Tailwind, or Shadcn.
disable-model-invocation: false
---

# Frontend Development

## Agent — load this skill automatically when

Designing or changing screens; editing `.tsx` under `src/app` or `src/components`; Tailwind/layout; Server vs Client Components; forms, Server Actions; shared UI from `src/components/ui`; a11y or Clean Architect visuals.

## Before coding

1. Read and apply `.cursor/rules/frontend-best-practices.mdc` (source of truth — do not restate it).
2. For forms, API routes, and untrusted input, apply Zod per `.cursor/rules/security-standards.mdc`.

## Output expectations

- Match existing naming, imports, and component patterns in the touched folder.
- Prefer `@/components/ui` primitives; use `cn` for conditional classes.
- Keep diffs scoped to the requested feature; avoid unrelated refactors.
