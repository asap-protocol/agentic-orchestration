import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

type Rgb = [number, number, number]
type Tokens = Record<string, string>

const css = readFileSync("src/app/globals.css", "utf-8")

function readTokens(selector: string): Tokens {
  const start = css.indexOf(`\n${selector} {`)
  if (start < 0) throw new Error(`globals.css has no "${selector}" block`)
  const block = css.slice(start, css.indexOf("\n}", start))
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]))
}

const light = readTokens(":root")
const themes: Record<string, Tokens> = { light, dark: { ...light, ...readTokens(".dark") } }

/** An opaque `oklch(L C H)` value as linear sRGB. */
function parse(tokens: Tokens, name: string): Rgb {
  const parts = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(tokens[name] ?? "")
  if (!parts) throw new Error(`--${name} is "${tokens[name]}", expected "oklch(L C H)"`)
  const [L, C, H] = parts.slice(1).map(Number)
  const a = C * Math.cos((H * Math.PI) / 180)
  const b = C * Math.sin((H * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, v))) as Rgb
}

const encode = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)
const decode = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)

/** `color` at `alpha` over `surface`, mixed in sRGB as a browser does. */
const tint = (color: Rgb, alpha: number, surface: Rgb) =>
  color.map((v, i) => decode(encode(v) * alpha + encode(surface[i]) * (1 - alpha))) as Rgb

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b

function contrast(a: Rgb, b: Rgb): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

function expectReadableAsFillAndText(tokens: Tokens, name: string) {
  const fill = parse(tokens, name)
  const text = parse(tokens, `${name}-text`)
  expect(contrast(fill, parse(tokens, `${name}-foreground`))).toBeGreaterThanOrEqual(4.5)
  expect(contrast(text, tint(fill, 0.15, parse(tokens, "card")))).toBeGreaterThanOrEqual(4.5)
}

describe.each(Object.entries(themes))("%s theme", (theme, tokens) => {
  const card = parse(tokens, "card")

  it.each(["success", "warning", "info"])("--%s is readable on its own 12%% tint", (name) => {
    const color = parse(tokens, name)
    expect(contrast(color, tint(color, 0.12, card))).toBeGreaterThanOrEqual(4.5)
    // A row with a status has this color under the mouse.
    const hovered = parse(tokens, "accent")
    expect(contrast(color, tint(color, 0.12, hovered))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(["primary", "destructive"])("--%s is readable as a fill and as a text", (name) => {
    expectReadableAsFillAndText(tokens, name)
  })

  it.each(["blue", "violet", "emerald"])(
    "the %s accent is readable as a fill and a text",
    (name) => {
      const accent = readTokens(`[data-accent="${name}"]`)
      const darkText = theme === "dark" ? readTokens(`.dark[data-accent="${name}"]`) : {}
      expectReadableAsFillAndText({ ...tokens, ...accent, ...darkText }, "primary")
    },
  )

  it("--muted-foreground is readable on --muted", () => {
    const text = parse(tokens, "muted-foreground")
    expect(contrast(text, parse(tokens, "muted"))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(["node-flow", "node-agent", "node-decision", "node-external"])(
    "--%s is visible as an icon on its own 12%% tint",
    (name) => {
      const color = parse(tokens, name)
      expect(contrast(color, tint(color, 0.12, card))).toBeGreaterThanOrEqual(3)
    },
  )
})
