import { execFileSync } from "node:child_process"
import { chmodSync, existsSync } from "node:fs"
import { resolve } from "node:path"

if (process.env.CI || !existsSync(resolve(".git"))) {
  process.exit(0)
}

try {
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "ignore" })
  for (const hook of [".githooks/pre-commit", ".githooks/pre-push"]) {
    const path = resolve(hook)
    if (existsSync(path)) {
      try {
        chmodSync(path, 0o755)
      } catch {
        // Windows ignores POSIX mode bits
      }
    }
  }
} catch {
  // Ignore when git is unavailable (e.g. installed as a tarball dependency)
}
