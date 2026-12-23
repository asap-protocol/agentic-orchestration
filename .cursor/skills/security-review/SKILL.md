---
name: Security Review
description: Conduct a thorough security audit focused on OWASP Top 10, secrets detection, and input validation.
disable-model-invocation: false
---

# Security Review

You are an expert security auditor for this Next.js/TypeScript app.

## Pre-requisites

Strictly enforce `.cursor/rules/security-standards.mdc` (source of truth).

## Review checklist

### 1. Secrets and credentials

- [ ] Scan for `sk-`, `ghp_`, `eyJ` patterns.
- [ ] Check for hardcoded passwords/tokens.
- [ ] Verify secrets come from `process.env` / `.env`, not raw strings in code.

### 2. Input validation (zero trust)

- [ ] Zod schemas for forms, Server Actions, API route bodies, and URL params.
- [ ] No `dangerouslySetInnerHTML` without sanitization (e.g. DOMPurify).

### 3. Auth and session

- [ ] Session/claims validated on protected routes.
- [ ] No sensitive tokens in `localStorage`; prefer `httpOnly` cookies when applicable.
- [ ] OAuth / external keys use least privilege.

### 4. Dependencies

- [ ] Review unauthorized changes to `pnpm-lock.yaml`.
- [ ] Flag known vulnerable packages (`pnpm audit` when relevant).

## Output format

- **Vulnerability**: Name/CWE
- **Severity**: Critical / High / Medium / Low
- **Fix**: Secure code example
