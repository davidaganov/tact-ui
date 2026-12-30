import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const root = resolve(import.meta.dirname, "..")
const temp = mkdtempSync(join(tmpdir(), "tact-ui-pkg-check-"))
const unpacked = join(temp, "unpacked")
const failures = []

const run = (title, command, args, cwd = root) => {
  console.log(`\n> ${title}`)
  const needsShell = process.platform === "win32" && (command === "pnpm" || command === "npm")
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: "inherit",
    shell: needsShell
  })
  if (result.status !== 0) failures.push(title)
  return result.status === 0
}

const walk = (dir, base = dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? walk(join(dir, entry.name), base)
      : [relative(base, join(dir, entry.name)).replaceAll("\\", "/")]
  )

try {
  run("publint", "pnpm", ["exec", "publint"])
  run("nuxt component files", process.execPath, [
    resolve(import.meta.dirname, "check-nuxt-components.mjs")
  ])

  // Verify resolver entrypoint matches dist exports
  console.log("\n> resolver entrypoint")
  const resolverMod = await import(pathToFileURL(resolve(root, "dist/resolver/index.js")).href)
  const resolver = resolverMod.default()
  const kit = await import(pathToFileURL(resolve(root, "dist/index.js")).href)
  const resolvedButton = resolver.resolve("TactButton")
  if (resolvedButton?.name !== "TactButton" || !kit[resolvedButton.name]) {
    console.error("Resolver failed to resolve TactButton")
    failures.push("resolver entrypoint")
  } else {
    console.log("Resolver entrypoint verified")
  }

  console.log("\n> component styles")
  const styles = walk(resolve(root, "dist"))
    .filter((file) => file.endsWith(".css"))
    .map((file) => readFileSync(resolve(root, "dist", file), "utf8"))
    .join("\n")
  if (styles.includes("--lightningcss-")) {
    console.error("`light-dark()` was replaced with variables that an app does not have")
    failures.push("component styles")
  } else {
    console.log("Component styles verified")
  }

  // Pack tarball (without re-running prepack build since dist is already built)
  if (
    run("npm pack", "npm", ["pack", "--ignore-scripts", "--silent", "--pack-destination", temp])
  ) {
    const tgzName = readdirSync(temp).find((file) => file.endsWith(".tgz"))
    if (!tgzName) {
      failures.push("tarball missing")
    } else {
      const tarball = join(temp, tgzName)
      mkdirSync(unpacked, { recursive: true })
      // Use relative paths from `temp` so GNU tar under Git Bash does not parse `C:` as a host.
      run("unpack tarball", "tar", ["-xzf", tgzName, "-C", "unpacked"], temp)

      const pkgDir = join(unpacked, "package")
      const files = walk(pkgDir)
      const TEST_ONLY = /\.(?:test|test-d|spec|bench|story)\.|\/__\w+__\//
      const strays = files.filter((file) => TEST_ONLY.test(file))
      console.log(`\n> packed files (${files.length} total)`)
      if (strays.length > 0) {
        console.error(`Test-only files leaked into tarball:\n  ${strays.join("\n  ")}`)
        failures.push("packed files")
      }

      const fileSet = new Set(files.map((file) => resolve(pkgDir, file)))
      const missingSources = []
      for (const file of files.filter((f) => f.endsWith(".js.map"))) {
        const mapPath = resolve(pkgDir, file)
        const map = JSON.parse(readFileSync(mapPath, "utf8"))
        for (const [index, source] of (map.sources ?? []).entries()) {
          if (
            map.sourcesContent?.[index] == null &&
            !fileSet.has(resolve(dirname(mapPath), map.sourceRoot ?? "", source))
          ) {
            missingSources.push(`${file} -> ${source}`)
          }
        }
      }
      if (missingSources.length > 0) {
        console.error(`Source map sources missing from tarball:\n  ${missingSources.join("\n  ")}`)
        failures.push("source map sources")
      } else {
        console.log("Source maps verified")
      }

      run("attw (nuxt & resolver: esm-only)", "pnpm", [
        "exec",
        "attw",
        tarball,
        "--profile",
        "esm-only",
        "--entrypoints",
        "./nuxt",
        "./resolver"
      ])

      run("attw (locales: bundler)", "pnpm", [
        "exec",
        "attw",
        tarball,
        "--profile",
        "esm-only",
        "--ignore-rules",
        "internal-resolution-error",
        "--entrypoints",
        "./locales"
      ])
    }
  }
} finally {
  rmSync(temp, { recursive: true, force: true })
}

if (failures.length > 0) {
  console.error(`\nPackage check failed: ${failures.join(", ")}`)
  process.exit(1)
}
console.log("\nPackage check passed")
