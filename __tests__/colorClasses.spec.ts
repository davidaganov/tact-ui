import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { expect, it } from "vitest"

const FAMILIES = "fg|surface|border|primary|secondary|success|warning|danger|info"
const USES =
  "bg|text|fill|stroke|from|via|to|ring|ring-offset|outline|border|border-[xytbse]|divide|decoration|accent|caret"
const COLOR_CLASS = new RegExp(
  `(?<![\\w-])(?:${USES})-((?:${FAMILIES})(?:-[a-z0-9]+)*)(?![\\w-])`,
  "g"
)

// Tailwind says nothing about a class that it does not know, the element just has no color
it("uses only colors that the theme has", () => {
  const theme = readFileSync("src/styles/theme-base.css", "utf8")
  const colors = new Set(Array.from(theme.matchAll(/--color-([\w-]+):/g), ([, name]) => name))
  const unknown = readdirSync("src", { recursive: true, encoding: "utf8" })
    .filter((file) => /\.(vue|ts)$/.test(file))
    .flatMap((file) =>
      Array.from(readFileSync(join("src", file), "utf8").matchAll(COLOR_CLASS))
        .filter(([, name]) => !colors.has(name))
        .map(([use]) => `${file}: ${use}`)
    )
  expect(colors.size).toBeGreaterThan(20)
  expect(unknown).toEqual([])
})
