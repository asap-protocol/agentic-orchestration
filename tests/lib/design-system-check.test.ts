import { describe, expect, it } from "vitest"
import { findViolations } from "../../scripts/design-system/check.mjs"

const rulesOf = (text: string, path = "src/components/example.tsx") =>
  findViolations(path, text).map((v) => v.rule)

describe("design system check", () => {
  it.each([
    ["text-emerald-500", "no-tailwind-palette"],
    ["dark:hover:border-l-rose-400", "no-tailwind-palette"],
    ["from-indigo-500", "no-tailwind-palette"],
    ["text-white", "no-black-or-white"],
    ["bg-black/60", "no-black-or-white"],
    ["shadow-[0_0_8px_rgba(0,0,0,0.4)]", "no-raw-color"],
    ["bg-[#1a1a1a]", "no-raw-color"],
    ["text-muted-foreground/70", "no-text-or-border-opacity"],
    ["border-border/50", "no-text-or-border-opacity"],
    ["border-t-primary/[0.3]", "no-text-or-border-opacity"],
    ["transition-all", "no-transition-all"],
    ["duration-200", "no-raw-duration"],
    ["shadow-xl", "no-heavy-shadow"],
    ["rounded-full", "no-rounded-full"],
  ])("rejects %s", (className, rule) => {
    expect(rulesOf(`<p className="flex ${className}" />`)).toEqual([rule])
  })

  it("accepts tokens, a tint of a background and a line height", () => {
    const classes =
      "text-sm/6 text-muted-foreground bg-success/12 border-border ring-ring/40 duration-fast shadow-md"
    expect(rulesOf(`<p className="${classes}" />`)).toEqual([])
  })

  it("finds a class in a list that goes over more than one line", () => {
    const [violation] = findViolations(
      "src/components/example.tsx",
      'cn(\n  "flex",\n  active\n    ? "bg-red-500"\n    : "bg-muted",\n)',
    )
    expect(violation).toMatchObject({ rule: "no-tailwind-palette", line: 4 })
  })

  it("permits rounded-full only in the files of the policy", () => {
    expect(rulesOf("rounded-full", "src/components/ui/avatar.tsx")).toEqual([])
  })
})
