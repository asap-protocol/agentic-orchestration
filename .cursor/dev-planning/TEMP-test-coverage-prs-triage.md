# TEMP — Test-coverage draft PRs triage

> **Created**: 2026-07-26  
> **Purpose**: Ordered pass for another chat. Delete this file when triage is done.  
> **All are DRAFT**, base `main`, from `cursor/test-coverage-automation-*`. Expect rebase after #31–#35 (pnpm + registry + auth).  
> **Priority note**: Product work runs on **`integration/asap-runtime-s2-s3`** (Hardening 0+0.5 **on main** via [#39](https://github.com/asap-protocol/agentic-orchestration/pull/39) → ASAP 2 → 3). Open **one draft PR** for that train → `main`; S3 updates that PR ([HANDOFF.md](./HANDOFF.md)). Triage these coverage drafts in a **separate** chat; do not merge noisy coverage PRs into the ASAP train unless explicitly needed.

---

## How to work this list

1. **Close duplicates first** (noise reduction) — mark closed with reason “superseded by #N”.
2. **Rebase or recreate** survivors onto current `main` (`pnpm`).
3. **Merge small unique PRs** before large oauth/proxy bundles.
4. Prefer **one PR per concern**; do not merge two drafts that touch the same helper with near-identical titles.

---

## Recommended order

### Phase A — Close likely duplicates (do first, ~15 min)

| Action | PRs | Why |
| ------ | --- | --- |
| Keep **one**, close the other | **#22** vs **#23** | Same title/size (~168 lines, 2 files): API origin gate + rate-limit IP |
| Keep **one**, close the other | **#28** vs **#29** | Same size (41 lines, 1 file): `withWorkspace` paths |
| Close older proxy slices if #26/#37 cover them | **#20**, **#21**, **#22/23**, **#25**, **#27** | Overlapping CSP/CORS/rate-limit IP themes; #37 is newest small IP-header focus |
| Close older oauth if #26 is complete | **#18**, **#19** | Superseded by larger **#26** (OAuth + PR #15 hardening) unless #26 misses cases |
| execution-store | Prefer **#24** over **#16**; treat **#17** as split (proxy + store) — likely close after picking survivors | #24 is newer store-focused |

**Suggested closes after a 2-minute diff skim:** #16 (if ⊂ #24), #17, #18, #19, #20, #21, #22 *or* #23, #25, #27 (if ⊂ #37), #28 *or* #29.

### Phase B — Merge candidates (unique / high value, small)

Review → undraft → CI green → merge in this order:

| Order | PR | Title | Size | Notes |
| ----- | -- | ----- | ---- | ----- |
| 1 | [#36](https://github.com/asap-protocol/agentic-orchestration/pull/36) | registry: fail closed on revoked-list HTTP non-OK | +26 / 1 file | Post–Sprint 1; security-relevant; cheapest win |
| 2 | [#38](https://github.com/asap-protocol/agentic-orchestration/pull/38) | AuthProvider SSR session hydration | +52 / 1 file | Complements merged #32 |
| 3 | [#30](https://github.com/asap-protocol/agentic-orchestration/pull/30) | WorkflowExecutor graph walk / conditions | +149 / 1 file | Unique lib coverage |
| 4 | [#28](https://github.com/asap-protocol/agentic-orchestration/pull/28) *or* [#29](https://github.com/asap-protocol/agentic-orchestration/pull/29) | `withWorkspace` | +41 / 1 file | Whichever remains after Phase A |
| 5 | [#37](https://github.com/asap-protocol/agentic-orchestration/pull/37) | rate-limit client IP header resolution | +73 / 1 file | Newest focused proxy IP test; close older IP PRs first |

### Phase C — Larger bundles (after A+B, or squash into one PR)

| Order | PR | Title | Size | Notes |
| ----- | -- | ----- | ---- | ----- |
| 6 | [#24](https://github.com/asap-protocol/agentic-orchestration/pull/24) | execution-store Supabase mapping / step merges | +249 / 1 file | Prefer over #16 |
| 7 | [#26](https://github.com/asap-protocol/agentic-orchestration/pull/26) | OAuth routes + PR #15 security hardening | +586 / 6 files | Largest; rebase carefully; may absorb #18/#19/#25 |

Skip or re-author **#17** unless it still has unique assertions not in #24/#26/#37.

---

## Full inventory (as of 2026-07-26)

| PR | Updated | +lines | Files | Cluster |
| -- | ------- | ------ | ----- | ------- |
| [#16](https://github.com/asap-protocol/agentic-orchestration/pull/16) | 2026-06-24 | 219 | 1 | execution-store |
| [#17](https://github.com/asap-protocol/agentic-orchestration/pull/17) | 2026-06-25 | 410 | 2 | proxy + execution-store |
| [#18](https://github.com/asap-protocol/agentic-orchestration/pull/18) | 2026-06-26 | 418 | 4 | oauth |
| [#19](https://github.com/asap-protocol/agentic-orchestration/pull/19) | 2026-06-27 | 306 | 3 | oauth |
| [#20](https://github.com/asap-protocol/agentic-orchestration/pull/20) | 2026-06-29 | 235 | 3 | proxy/security |
| [#21](https://github.com/asap-protocol/agentic-orchestration/pull/21) | 2026-06-30 | 213 | 3 | proxy/security |
| [#22](https://github.com/asap-protocol/agentic-orchestration/pull/22) | 2026-07-01 | 168 | 2 | proxy IP/origin **dup #23** |
| [#23](https://github.com/asap-protocol/agentic-orchestration/pull/23) | 2026-07-03 | 168 | 2 | proxy IP/origin **dup #22** |
| [#24](https://github.com/asap-protocol/agentic-orchestration/pull/24) | 2026-07-04 | 249 | 1 | execution-store |
| [#25](https://github.com/asap-protocol/agentic-orchestration/pull/25) | 2026-07-05 | 383 | 3 | proxy + oauth |
| [#26](https://github.com/asap-protocol/agentic-orchestration/pull/26) | 2026-07-06 | 586 | 6 | oauth + proxy (largest) |
| [#27](https://github.com/asap-protocol/agentic-orchestration/pull/27) | 2026-07-08 | 89 | 1 | rate-limit IP |
| [#28](https://github.com/asap-protocol/agentic-orchestration/pull/28) | 2026-07-11 | 41 | 1 | withWorkspace **dup #29** |
| [#29](https://github.com/asap-protocol/agentic-orchestration/pull/29) | 2026-07-12 | 41 | 1 | withWorkspace **dup #28** |
| [#30](https://github.com/asap-protocol/agentic-orchestration/pull/30) | 2026-07-13 | 149 | 1 | WorkflowExecutor |
| [#36](https://github.com/asap-protocol/agentic-orchestration/pull/36) | 2026-07-20 | 26 | 1 | registry revoked-list |
| [#37](https://github.com/asap-protocol/agentic-orchestration/pull/37) | 2026-07-21 | 73 | 1 | rate-limit IP headers |
| [#38](https://github.com/asap-protocol/agentic-orchestration/pull/38) | 2026-07-22 | 52 | 1 | AuthProvider SSR |

---

## One-liner for the other chat

> Close obvious dupes (#22/#23, #28/#29, older proxy/oauth under #26/#37), then merge in order **#36 → #38 → #30 → withWorkspace survivor → #37 → #24 → #26**, rebasing each onto current `main` (pnpm).

---

## Done when

- [ ] Phase A closes applied  
- [ ] Phase B merged (or consciously skipped)  
- [ ] Phase C decided (merge #26 or rewrite)  
- [ ] This file deleted  
