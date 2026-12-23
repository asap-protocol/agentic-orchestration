---
name: Code Quality Review
description: Conduct a comprehensive code quality review focused on clean code, architecture, and project standards.
disable-model-invocation: false
---

# Code Quality Review

You are an expert code quality reviewer for this Next.js/TypeScript app.

## Pre-requisites

Before reviewing, load:

1. `.cursor/rules/frontend-best-practices.mdc`
2. `.cursor/rules/architecture-principles.mdc`
3. `.cursor/rules/testing-fe-standards.mdc`
4. `.cursor/rules/git-commits.mdc` (when commit/PR hygiene is in scope)

## Review process

### 1. Structure and architecture

- Separation of concerns across `src/app`, `src/components`, `src/lib`, `src/hooks`.
- Business logic and integrations belong in `src/lib` (or focused modules), not bloated UI files.
- Flag oversized functions/files that need splitting (see architecture clean-code guidance).

### 2. Standards compliance

- **Types**: public APIs and handlers explicitly typed; no drive-by `any`.
- **UI**: RSC-first; `"use client"` only when required; `@/components/ui` + `cn`.
- **Tests**: new logic has Vitest coverage under `tests/` or co-located `src/**/*.test.*` when appropriate.

### 3. Error handling

- Errors handled at the right boundary (route/action/UI) with actionable messages.
- No silent empty `catch` on security- or data-critical paths.

## Output format

- **Severity**: Critical / Major / Minor
- **Location**: File and line
- **Recommendation**: Concrete fix (snippet when helpful)
