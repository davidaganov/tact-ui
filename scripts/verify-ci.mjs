import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"

const GENERATED_FILES = ["llms.txt", "llms-full.txt", "tokens.json", "src/unprefixed.ts"]
const BUILD_TRIGGERS = [
  /^src\//,
  /^scripts\//,
  /^package\.json$/,
  /^vite\.config\./,
  /^tsconfig.*\.json$/,
  /^(?:llms(?:-full)?\.txt|tokens\.json)$/
]
const LINT_CONFIG_TRIGGERS = [/^eslint\.config\./, /^package\.json$/]
const FORMAT_CONFIG_TRIGGERS = [/^\.prettierrc/, /^prettier\.config\./, /^package\.json$/]

const isFast = process.argv.includes("--fast")

const runScript = (script) => {
  execFileSync(process.execPath, ["--run", script], { stdio: "inherit" })
}

const runNode = (...args) => {
  execFileSync(process.execPath, args, { stdio: "inherit" })
}

const getChangedFiles = () => {
  try {
    const base = execFileSync("git", ["merge-base", "origin/main", "HEAD"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"]
    }).trim()
    const out = execFileSync("git", ["diff", "--name-only", "--diff-filter=ACMR", "-z", base], {
      encoding: "utf8"
    })
    return out
      .split("\0")
      .filter(Boolean)
      .filter((file) => existsSync(file))
  } catch {
    return null
  }
}

const checkGeneratedClean = () => {
  try {
    execFileSync("git", ["diff", "--exit-code", "--", ...GENERATED_FILES], { stdio: "inherit" })
  } catch {
    console.error(
      "\nGenerated files changed after `pnpm build`:\n  " +
        GENERATED_FILES.join(", ") +
        "\nStage and commit the regenerated files before pushing.\n"
    )
    process.exit(1)
  }
}

const buildFastSteps = () => {
  const changed = getChangedFiles()
  if (!changed) {
    return [
      { label: "type-check", run: () => runScript("type-check") },
      { label: "lint", run: () => runScript("lint") },
      { label: "format:check", run: () => runScript("format:check") },
      { label: "build", run: () => runScript("build") },
      { label: "generated docs clean", run: () => checkGeneratedClean() }
    ]
  }

  const steps = [{ label: "type-check", run: () => runScript("type-check") }]

  const needsFullLint = changed.some((f) => LINT_CONFIG_TRIGGERS.some((re) => re.test(f)))
  const lintFiles = changed.filter((f) => /\.(?:vue|[cm]?[jt]sx?)$/.test(f))
  if (needsFullLint) {
    steps.push({ label: "lint (full)", run: () => runScript("lint") })
  } else if (lintFiles.length > 0) {
    steps.push({
      label: `lint (${lintFiles.length} changed)`,
      run: () => runNode("node_modules/eslint/bin/eslint.js", "--", ...lintFiles)
    })
  }

  const needsFullFormat = changed.some((f) => FORMAT_CONFIG_TRIGGERS.some((re) => re.test(f)))
  const formatFiles = changed.filter((f) =>
    /\.(?:vue|[cm]?[jt]sx?|json|css|md|html|ya?ml)$/.test(f)
  )
  if (needsFullFormat) {
    steps.push({ label: "format:check (full)", run: () => runScript("format:check") })
  } else if (formatFiles.length > 0) {
    steps.push({
      label: `format:check (${formatFiles.length} changed)`,
      run: () =>
        runNode(
          "node_modules/prettier/bin/prettier.cjs",
          "--check",
          "--ignore-unknown",
          "--",
          ...formatFiles
        )
    })
  }

  const needsBuild = changed.some((f) => BUILD_TRIGGERS.some((re) => re.test(f)))
  if (needsBuild) {
    steps.push({ label: "build", run: () => runScript("build") })
    steps.push({ label: "generated docs clean", run: () => checkGeneratedClean() })
  } else {
    console.log("Skipping build & generated-docs check: no source/build files changed.")
  }

  return steps
}

const STEPS = isFast
  ? buildFastSteps()
  : [
      { label: "type-check", run: () => runScript("type-check") },
      { label: "lint", run: () => runScript("lint") },
      { label: "format:check", run: () => runScript("format:check") },
      { label: "test", run: () => runScript("test") },
      { label: "build", run: () => runScript("build") },
      { label: "generated docs clean", run: () => checkGeneratedClean() },
      { label: "build:playground", run: () => runScript("build:playground") },
      { label: "check:pkg", run: () => runScript("check:pkg") },
      { label: "check:size", run: () => runScript("check:size") },
      { label: "check:addons", run: () => runScript("check:addons") },
      { label: "test:geometry", run: () => runScript("test:geometry") }
    ]

const started = Date.now()

for (const [index, step] of STEPS.entries()) {
  console.log(`\n[${index + 1}/${STEPS.length}] ${step.label}`)
  step.run()
}

const seconds = ((Date.now() - started) / 1000).toFixed(1)
console.log(`\nAll ${STEPS.length} CI checks passed in ${seconds}s.`)
