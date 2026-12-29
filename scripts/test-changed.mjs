import { execFileSync } from "node:child_process"

const FULL_TEST_TRIGGERS = [
  /^src\/lib\//,
  /^src\/styles\//,
  /^src\/composables\//,
  /^src\/types\//,
  /^package\.json$/,
  /^vitest\.config\./,
  /^tsconfig.*\.json$/
]

const getBaseRef = () => {
  const envBase = process.env.TACT_DIFF_BASE?.trim()
  if (envBase) return envBase
  try {
    return execFileSync("git", ["merge-base", "origin/main", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim()
  } catch {
    return null
  }
}

const getChangedFiles = (base) => {
  try {
    const out = execFileSync("git", ["diff", "--name-only", "-z", base], { encoding: "utf8" })
    return out.split("\0").filter(Boolean)
  } catch {
    return null
  }
}

const runVitest = (...args) => {
  execFileSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", ...args], {
    stdio: "inherit"
  })
}

const base = getBaseRef()
const changed = base ? getChangedFiles(base) : null

if (!base || !changed) {
  console.log("Could not determine git diff base — running full unit test suite.")
  runVitest()
  process.exit(0)
}

if (changed.length === 0) {
  console.log("No changed files detected — skipping unit tests.")
  process.exit(0)
}

const needsFullSuite = changed.some((file) => FULL_TEST_TRIGGERS.some((re) => re.test(file)))

if (needsFullSuite) {
  console.log("Shared core files changed — running full unit test suite.")
  runVitest()
  process.exit(0)
}

console.log(
  `Running affected unit tests since ${base.slice(0, 8)} + design-system & a11y guards...`
)
runVitest("--changed", base, "--passWithNoTests")

const touchesUi = changed.some((file) => file.startsWith("src/") || file.startsWith("__tests__/"))
if (touchesUi) {
  runVitest("__tests__/uiDesignSystem.spec.ts", "__tests__/a11y.spec.ts")
}
