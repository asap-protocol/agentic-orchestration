# Experience overhaul: sprint tasks

> **Status**: Sprints 0, 1 and 2 are on `main` (PRs #55 to #58). Sprint 3 is done and in review (PRs #62 to #64). Sprints 4 and 5 are planned.
> **Source**: full review of the running app, the code and the design system at `6b20736`
> **Evidence**: [findings.md](./findings.md)
> **Handoff and git**: [HANDOFF.md](../../HANDOFF.md)

## Result of the review

The base is good: calm defaults, a shared component library, a useful node list, undo, and a command palette. Three problems hide it.

1. The app does not tell the truth. Actions fail with no message, settings do not save, and the runs page shows invented runs.
2. The builder does not show its own subject. The canvas is small, conditions do not work, and the graph stays still during a run.
3. The design system has rules but few meanings. No color stands for success or warning, and the check does not see most of the exceptions.

During the review, four holes in security and data appeared. They come first.

Two separate reviews gave these scores. They did not see the results of each other.

| Review | Score | Weakest points |
| ------ | ----- | -------------- |
| Experience (10 usability heuristics, 0 to 4 each) | 21 of 40 | Status of the system, error messages, help, freedom to undo |
| Technical (5 areas, 0 to 4 each) | 12 of 20 | Access 2, responsive 2, generic patterns 2. Speed 3, themes 3 |

## Order

| Sprint | Doc | What the user gets | Size | Waits for |
| ------ | --- | ------------------ | ---- | --------- |
| 0 | [sprint-0-close-data-holes.md](./sprint-0-close-data-holes.md) | Private agents and connections that stay | 4 PRs | Nothing |
| 1 | [sprint-1-trust.md](./sprint-1-trust.md) | Every action has an honest result. No lost work | 11 PRs, small | 0, task 1.0 only |
| 2 | [sprint-2-design-system.md](./sprint-2-design-system.md) | One look and one meaning per color | 8 to 12 PRs | 1 |
| 3 | [sprint-3-builder.md](./sprint-3-builder.md) | A canvas that shows the work and the run | 1 train | 2 (2.0, 3.0), ASAP S3 |
| 4 | [sprint-4-pages.md](./sprint-4-pages.md) | Clear names, a useful home, real run details | 8 PRs | 2 |
| 5 | [sprint-5-motion-access-speed.md](./sprint-5-motion-access-speed.md) | Works with a keyboard, with less motion, and fast | 5 PRs | 3 and 4 for the parts they create |

```text
main
 ├─ Sprint 0, task 1.0 (hotfix)          ← first
 ├─ Sprint 0, tasks 2.0 to 4.0   ∥   Sprint 1
 ├─ ASAP S3                       (Sprint 1 task 3.0 is on main before ASAP S3 task 2.1)
 ├─ Sprint 2
 └─ Sprint 3 train   ∥   Sprint 4   →   Sprint 5
```

If there is time for one sprint only, do 0 and then tasks 1.0 to 5.0 of Sprint 1.

## Decisions

Each decision has a default. The plan uses the default until the user changes it.

| # | Question | Default in this plan | Other option |
| - | -------- | -------------------- | ------------ |
| 1 | Settings that do nothing | Remove them | Build them, with a table per workspace |
| 2 | Simulated steps (guardrail, approval, MCP, file search) | Keep them, with a clear "Simulated" tag | Hide them until they work |
| 3 | How a condition chooses | Match the label of the branch with the last output | Ask a model to choose, which costs one call per condition |
| 4 | Builder on a phone | Look and run, no edit | Full edit |
| 5 | Name of the product | Open. The page title says "Agent Builder", and the domain says "open-agentic-flow" | |
| 6 | Animated background of the sign-in page. It is invisible today | Remove it | Make it visible, for 227 KB |
| 7 | Order with the ASAP train | Sprint 0 and Sprint 1 go to `main` first, as small PRs. Sprint 3 waited for ASAP S3 only, which is on `main` since 2026-12-24. ASAP S2 is postponed | Put them on the train |
| 8 | Tools of an agent in a workflow run | Call only `calculate`. Show the four tools that give invented answers as "Simulated" (decided on 2026-12-23) | Call all five, or leave the field out |

## Rules for every PR

- A bug starts with a failing test.
- 10 files and 300 changed lines at most. Sprint 2 task 5.0 is the exception, because it only deletes.
- `pnpm run check` is green. UI changes have images of both themes at 1440 px and 390 px in the PR.
- New color, duration or radius values go into the tokens first.

## How we know that it worked

| Measure | Today | Target |
| ------- | ----- | ------ |
| API routes for agents that answer without a session | 3 | 0 |
| Write actions that fail with no message | 5, plus every builder toast | 0 |
| Run and Save visible at 1280 px | No | Yes |
| Canvas width at 1440 px with nothing selected | 576 px | 1,100 px or more |
| Pages that crash on a 500 | 2 | 0 |
| Pages that scroll sideways at 390 px | 3 | 0 |
| Controls on `/settings` that keep their value | Appearance only | All |
| Contrast of the default button in dark | 3.7:1 | 4.5:1 or more |
| Critical axe problems, both themes, dialogs open | Runs 1, settings 3, registry 1, agent dialog 6 | 0 |
| JavaScript for the hidden sign-in background | 227 KB | 0 |

## Not in this plan

- Real work for guardrail, approval and file search. This is product work, not experience work. Each one needs its own spec.
- Comments and live editing by more than one person.
- A new visual identity. The review found no need for it. The change is in meaning and behavior.
