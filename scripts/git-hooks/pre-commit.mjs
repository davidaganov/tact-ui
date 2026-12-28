import { execFileSync } from "node:child_process"

const listFiles = (...args) =>
  execFileSync("git", ["diff", "--name-only", "-z", ...args], { encoding: "utf8" })
    .split("\0")
    .filter(Boolean)

// Node starts the tools itself: on Windows pnpm is `pnpm.exe` or `pnpm.cmd`, depending on how it was
// installed, and a shell would split file names with spaces
const node = (...args) => execFileSync(process.execPath, args, { stdio: "inherit" })

const stagedFiles = listFiles("--cached", "--diff-filter=ACMR")

if (stagedFiles.length === 0) {
  process.exit(0)
}

// Formatting a file and staging it again would also commit the changes that were left out of it
const unstagedFiles = new Set(listFiles())
const partlyStagedFiles = stagedFiles.filter((file) => unstagedFiles.has(file))
const fixableFiles = stagedFiles.filter((file) => !unstagedFiles.has(file))

if (partlyStagedFiles.length > 0) {
  console.log(
    `Staged only in part, so not linted or formatted:\n  ${partlyStagedFiles.join("\n  ")}`
  )
}

const lintFiles = fixableFiles.filter((file) => /\.(?:vue|[cm]?[jt]sx?)$/.test(file))
const formatFiles = fixableFiles.filter((file) =>
  /\.(?:vue|[cm]?[jt]sx?|json|css|md|html|ya?ml)$/.test(file)
)

if (lintFiles.length > 0) {
  // Only errors stop a commit, as in CI: some warnings are known false alarms, see `eslint.config.mjs`
  node("node_modules/eslint/bin/eslint.js", "--fix", "--", ...lintFiles)
}

if (formatFiles.length > 0) {
  node(
    "node_modules/prettier/bin/prettier.cjs",
    "--write",
    "--ignore-unknown",
    "--",
    ...formatFiles
  )
}

if (lintFiles.length > 0 || formatFiles.length > 0) {
  execFileSync("git", ["add", "--", ...new Set([...lintFiles, ...formatFiles])], {
    stdio: "inherit"
  })
}

const touchesSource = stagedFiles.some(
  (file) => file.startsWith("src/") || file.startsWith("__tests__/")
)

if (touchesSource) {
  node("--run", "test:ui")
  node("--run", "test:a11y")
}
