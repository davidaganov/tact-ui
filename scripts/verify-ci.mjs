import { execFileSync } from "node:child_process"

const GENERATED_FILES = ["llms.txt", "llms-full.txt", "tokens.json", "src/unprefixed.ts"]

const isFast = process.argv.includes("--fast")

const STEPS = [
  { label: "type-check", run: () => runScript("type-check") },
  { label: "lint", run: () => runScript("lint") },
  { label: "format:check", run: () => runScript("format:check") },
  ...(isFast ? [] : [{ label: "test", run: () => runScript("test") }]),
  { label: "build", run: () => runScript("build") },
  { label: "generated docs clean", run: () => checkGeneratedClean() },
  ...(isFast
    ? []
    : [
        { label: "build:playground", run: () => runScript("build:playground") },
        { label: "check:pkg", run: () => runScript("check:pkg") },
        { label: "check:size", run: () => runScript("check:size") },
        { label: "test:geometry", run: () => runScript("test:geometry") }
      ])
]

const runScript = (script) => {
  execFileSync(process.execPath, ["--run", script], { stdio: "inherit" })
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

const started = Date.now()

for (const [index, step] of STEPS.entries()) {
  console.log(`\n[${index + 1}/${STEPS.length}] ${step.label}`)
  step.run()
}

const seconds = ((Date.now() - started) / 1000).toFixed(1)
console.log(`\nAll ${STEPS.length} CI checks passed in ${seconds}s.`)
