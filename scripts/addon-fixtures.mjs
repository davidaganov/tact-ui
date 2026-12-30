import { execFileSync } from "node:child_process"
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { addons } from "./addons.mjs"

export const pkg = JSON.parse(readFileSync("package.json", "utf8"))
const optional = Object.keys(pkg.peerDependenciesMeta)
const required = Object.keys(pkg.peerDependencies).filter((name) => !optional.includes(name))
const versions = (names) =>
  Object.fromEntries(
    names.map((name) => [
      name,
      JSON.parse(readFileSync(resolve("node_modules", name, "package.json"), "utf8")).version
    ])
  )
export const folder = (id) => id.replaceAll("/", "-")
export const installFixtures = (root, report, selectedAddons = addons) => {
  const cases = [{ id: "core", peers: [] }, ...selectedAddons, { id: "all", peers: optional }]
  console.log("Fixtures", root, `(${cases.length} apps)`)
  execFileSync("npm", ["pack", "--ignore-scripts", "--silent", "--pack-destination", root], {
    shell: process.platform === "win32"
  })
  const file = pkg.name + "-" + pkg.version + ".tgz"
  copyFileSync(join(root, file), join(root, "kit.tgz"))
  writeFileSync(
    join(root, "pnpm-workspace.yaml"),
    "packages: ['apps/*']\nautoInstallPeers: false\nhoist: false\ndedupePeerDependents: false\n"
  )
  writeFileSync(
    join(root, "package.json"),
    JSON.stringify({
      private: true,
      packageManager: pkg.packageManager,
      devDependencies: { "@babel/types": "^7.28.0" }
    })
  )
  for (const { id, peers } of cases) {
    const dir = join(root, "apps", folder(id))
    mkdirSync(dir, { recursive: true })
    const dependencies = {
      ...versions([
        ...required,
        ...peers,
        "vite",
        "@tailwindcss/vite",
        "typescript",
        "vue-tsc",
        "@types/node"
      ]),
      nuxt: "4.7.1",
      rolldown: JSON.parse(readFileSync("node_modules/vite/package.json", "utf8")).dependencies
        .rolldown,
      "tact-ui": "file:../../kit.tgz"
    }
    // pnpm does not install transitive peers either when autoInstallPeers is off.
    for (const peer of peers) {
      const meta = JSON.parse(readFileSync(resolve("node_modules", peer, "package.json"), "utf8"))
      for (const [name, range] of Object.entries(meta.peerDependencies ?? {})) {
        if (!meta.peerDependenciesMeta?.[name]?.optional) dependencies[name] ??= range
      }
    }
    writeFileSync(
      join(dir, "package.json"),
      JSON.stringify(
        { name: "fixture-" + folder(id), private: true, type: "module", dependencies },
        null,
        2
      )
    )
  }
  execFileSync("pnpm", ["install", "--ignore-scripts", "--prefer-offline"], {
    cwd: root,
    shell: process.platform === "win32",
    stdio: "inherit"
  })
  mkdirSync(report, { recursive: true })
  copyFileSync(join(root, "pnpm-lock.yaml"), join(report, "pnpm-lock.yaml"))
  return root
}
