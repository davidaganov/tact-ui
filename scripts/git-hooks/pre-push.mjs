import { execFileSync } from "node:child_process"

const pnpmCmd = process.platform === "win32" ? "pnpm.cmd" : "pnpm"

const run = (cmd, args) => {
  execFileSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32" })
}

const branch = execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], {
  encoding: "utf8"
}).trim()

if (branch === "main" && process.env.ALLOW_MAIN_PUSH !== "1") {
  console.error(
    "\nDirect push to 'main' is blocked.\n" +
      "Create a branch (e.g. feature/<name> or fix/<name>) and open a Pull Request.\n" +
      "Maintainers can override intentionally with ALLOW_MAIN_PUSH=1.\n"
  )
  process.exit(1)
}

run(pnpmCmd, ["type-check"])
run(pnpmCmd, ["test"])
