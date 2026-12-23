#!/usr/bin/env node
/**
 * Finds the values that DESIGN.md does not permit. The rules are in policy.json.
 *
 * Usage: node scripts/design-system/check.mjs
 */
import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = fileURLToPath(new URL("../..", import.meta.url))
const policy = JSON.parse(readFileSync(new URL("policy.json", import.meta.url), "utf-8"))

/**
 * Reads the whole text, so a class list can go over more than one line.
 *
 * @param {string} path
 * @param {string} text
 * @returns {{ rule: string, message: string, match: string, line: number }[]}
 */
export function findViolations(path, text) {
  return policy.rules
    .filter((rule) => !rule.allowedIn?.some((start) => path.startsWith(start)))
    .flatMap((rule) =>
      [...text.matchAll(new RegExp(rule.pattern, "g"))].map((match) => ({
        rule: rule.id,
        message: rule.message,
        match: match[0],
        line: text.slice(0, match.index).split("\n").length,
      })),
    )
}

function main() {
  const paths = readdirSync(join(ROOT, "src"), { recursive: true })
    .map((path) => `src/${path.replaceAll("\\", "/")}`)
    .filter((path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path))

  let count = 0
  for (const path of paths) {
    for (const v of findViolations(path, readFileSync(join(ROOT, path), "utf-8"))) {
      count++
      console.error(`${path}:${v.line}  ${v.match}  (${v.rule})\n  ${v.message}`)
    }
  }
  if (count > 0) {
    console.error(`\nDesign system: ${count} violation(s). See DESIGN.md.`)
    process.exit(1)
  }
  console.log(`Design system: ${paths.length} files, no violations`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
