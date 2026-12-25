import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"

// Git passes a line for every ref: <local ref> <local commit> <remote ref> <remote commit>.
// The current branch does not matter: `git push origin fix/a:main` also changes `main`, and a release
// tag can be pushed while on `main`.
const pushes = readFileSync(0, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [, commit, remoteRef] = line.split(" ")
    return { remoteRef, isDeletion: /^0+$/.test(commit) }
  })

if (
  pushes.some(({ remoteRef }) => remoteRef === "refs/heads/main") &&
  process.env.ALLOW_MAIN_PUSH !== "1"
) {
  console.error(
    "\nDirect push to 'main' is blocked.\n" +
      "Create a branch (e.g. feature/<name> or fix/<name>) and open a Pull Request.\n" +
      "Maintainers can override intentionally with ALLOW_MAIN_PUSH=1.\n"
  )
  process.exit(1)
}

if (pushes.some(({ isDeletion }) => !isDeletion)) {
  for (const script of ["type-check", "test"]) {
    execFileSync(process.execPath, ["--run", script], { stdio: "inherit" })
  }
}
