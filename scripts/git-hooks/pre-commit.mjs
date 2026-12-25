import { execFileSync } from "node:child_process"

const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm"

const run = (cmd, args) => {
  execFileSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" })
}

const rawStaged = execFileSync(
  "git",
  ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"],
  {
    encoding: "utf8"
  }
)
const stagedFiles = rawStaged.split("\0").filter(Boolean)

if (stagedFiles.length === 0) {
  process.exit(0)
}

const lintFiles = stagedFiles.filter((file) => /\.(?:vue|[cm]?[jt]sx?)$/.test(file))
const formatFiles = stagedFiles.filter((file) =>
  /\.(?:vue|[cm]?[jt]sx?|json|css|md|html|ya?ml)$/.test(file)
)

if (lintFiles.length > 0) {
  run(pnpmCmd, ["exec", "eslint", "--fix", "--max-warnings=0", "--", ...lintFiles])
}

if (formatFiles.length > 0) {
  run(pnpmCmd, ["exec", "prettier", "--write", "--ignore-unknown", "--", ...formatFiles])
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
  run(pnpmCmd, ["test:ui"])
  run(pnpmCmd, ["test:a11y"])
}
