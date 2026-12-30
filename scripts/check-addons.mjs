import assert from "node:assert/strict"
import { execFileSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync
} from "node:fs"
import { createRequire } from "node:module"
import { tmpdir } from "node:os"
import { dirname, join, relative, resolve } from "node:path"
import ts from "typescript"
import { consumer } from "./addon-consumer.mjs"
import { folder, installFixtures, pkg } from "./addon-fixtures.mjs"
import { checkNuxt } from "./addon-nuxt.mjs"
import { addons } from "./addons.mjs"

const report = resolve("test-results/addons")
const filterTokens = (process.env.TACT_ADDON ?? "")
  .split(",")
  .map((token) => token.trim())
  .filter(Boolean)
const targetAddons = filterTokens.length
  ? addons.filter((entry) => filterTokens.includes(entry.id) || filterTokens.includes(entry.group))
  : addons
if (filterTokens.length && targetAddons.length === 0) {
  throw new Error(
    `TACT_ADDON="${process.env.TACT_ADDON}" matched no entries in scripts/addons.json`
  )
}
const hasTarget = (id) => targetAddons.some((entry) => entry.id === id)
const read = (file) => readFileSync(file, "utf8")
const peers = Object.keys(pkg.peerDependenciesMeta)
const navigation = read("playground/src/navigation.ts")
const ids = new Set(addons.map((a) => a.id))
assert.equal(ids.size, addons.length)
for (const a of addons) {
  const entry = pkg.exports["./" + a.id]
  assert.equal(entry?.import, "./dist/" + a.dir + "/index.js")
  assert.equal(entry.types, "./dist/" + a.dir + "/index.d.ts")
  assert(existsSync(entry.types) && existsSync(entry.import), a.pkg + " missing build")
  assert.equal(pkg.exports["./" + a.id + "/style.css"], "./dist/" + a.dir + "/style.css")
  assert(existsSync("dist/" + a.dir + "/style.css"))
  assert(navigation.includes('"tact-ui/' + a.group + '"'), "Missing playground group " + a.group)
  for (const peer of a.peers) {
    assert(
      pkg.peerDependenciesMeta[peer]?.optional &&
        pkg.peerDependencies[peer] &&
        pkg.devDependencies[peer] &&
        !pkg.dependencies[peer],
      "Invalid peer " + peer
    )
  }
}
for (const peer of peers)
  assert(
    addons.some((a) => a.peers.includes(peer)),
    "Unregistered peer " + peer
  )
for (const key of Object.keys(pkg.exports)) {
  if (
    ![".", "./nuxt", "./nuxt/toast-plugin", "./unprefixed", "./resolver", "./locales"].includes(
      key
    ) &&
    pkg.exports[key].import
  )
    assert(ids.has(key.slice(2)), "Unregistered export " + key)
}

// Type-only dependencies and unused dynamic imports disappear from bundle statistics.
for (const file of readdirSync("src", { recursive: true })) {
  if (!/\.(ts|vue)$/.test(file)) continue
  const path = file.replaceAll("\\", "/")
  const owner = addons
    .filter((a) => path.startsWith(a.dir + "/"))
    .sort((a, b) => b.dir.length - a.dir.length)[0]
  const source = read(join("src", file))
  assert(!/import\.meta\.glob/.test(source), "Unbounded runtime glob in " + path)
  for (const { fileName: id } of ts.preProcessFile(source, true, true).importedFiles) {
    const target = id.startsWith(".")
      ? relative("src", resolve("src", dirname(file), id)).replaceAll("\\", "/")
      : id.replace(/^(@|tact-ui)\//, "")
    const other = addons.find((a) => target === a.dir || target.startsWith(a.dir + "/"))
    if (other) assert.equal(other.group, owner?.group, path + " imports " + id)
    for (const peer of peers)
      if (id === peer || id.startsWith(peer + "/"))
        assert(owner?.peers.includes(peer), path + " imports " + peer)
  }
}

const types = (dir) => {
  writeFileSync(join(dir, "types.ts"), 'export { TactButton,TactProvider } from "tact-ui"')
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        noEmit: true,
        skipLibCheck: false,
        strict: true,
        target: "ESNext",
        module: "ESNext",
        moduleResolution: "Bundler",
        types: ["node"]
      },
      files: ["types.ts"]
    })
  )
  execFileSync("pnpm", ["exec", "vue-tsc", "-p", "tsconfig.json"], {
    cwd: dir,
    stdio: "inherit",
    shell: process.platform === "win32"
  })
}

// Compare the same installed core with and without the actual optional files.
const checkCoreOnly = async (root, core, expected) => {
  const dist = realpathSync(join(core, "node_modules/tact-ui/dist"))
  const excluded = join(root, "excluded")
  mkdirSync(excluded)
  const groups = new Set(addons.map((addon) => addon.group))
  for (const group of groups) renameSync(join(dist, group), join(excluded, group))
  try {
    for (const theme of ["theme", "integration"]) {
      const bare = await consumer(core, report, "core-only-" + theme, [], theme)
      assert.deepEqual(bare, expected[theme])
    }
  } finally {
    for (const group of groups) renameSync(join(excluded, group), join(dist, group))
  }
}

const run = async (root) => {
  const app = (id) => join(root, "apps", folder(id))
  const core = app("core")
  const all = app("all")
  for (const a of [{ id: "core", peers: [] }, ...targetAddons]) {
    const kit = createRequire(realpathSync(join(app(a.id), "node_modules/tact-ui/dist/index.js")))
    for (const peer of peers) {
      if (!a.peers.includes(peer))
        assert.throws(() => kit.resolve(peer), /Cannot find module/, a.id + " can resolve " + peer)
    }
  }
  types(core)
  // A unique utility per entry exposes accidental Tailwind scans, even for
  // addons whose current classes are a subset of the core utilities.
  const markers = new Map(addons.map((addon, index) => [addon, "98765" + index]))
  const installs = new Set(
    [core, all, ...targetAddons.map((a) => app(a.id))].map((dir) =>
      realpathSync(join(dir, "node_modules/tact-ui/dist"))
    )
  )
  for (const dist of installs) {
    for (const [addon, marker] of markers) {
      writeFileSync(
        join(dist, addon.dir, "isolation-marker.js"),
        'export default "z-[' + marker + ']"',
        { flag: "wx" }
      )
    }
  }
  const verifyStyles = (name, selected) => {
    const expanded = new Set(selected)
    for (const entry of selected) {
      for (const includedId of entry.includes ?? []) {
        const target = addons.find((a) => a.id === includedId)
        if (target) expanded.add(target)
      }
    }
    const css = read(join(report, name + "-client.css"))
    assert.equal(
      css.includes(".vue-flow__minimap-svg"),
      selected.some((entry) => entry.id === "flow/minimap"),
      name + " minimap styles"
    )
    for (const [entry, marker] of markers)
      assert.equal(
        css.includes("z-index:" + marker + "}"),
        expanded.has(entry),
        name + " CSS " + entry.id
      )
  }
  const expected = {}
  for (const theme of ["theme", "integration"]) {
    expected[theme] = await consumer(core, report, "core-" + theme, [], theme)
    verifyStyles("core-" + theme, [])
    assert.deepEqual(await consumer(all, report, "all-" + theme, [], theme), expected[theme])
  }
  await checkCoreOnly(root, core, expected)
  await assert.rejects(
    consumer(
      all,
      report,
      "unexpected-lazy",
      [],
      "theme",
      'globalThis.lazy = () => import("tact-ui/kanban")'
    ),
    /Leaked kanban/
  )
  if (hasTarget("charts")) {
    await assert.rejects(
      consumer(core, report, "missing", [addons.find((a) => a.id === "charts")]),
      /echarts/
    )
  }
  for (const a of targetAddons) {
    const dir = app(a.id)
    for (const theme of ["theme", "integration"]) {
      const result = await consumer(dir, report, folder(a.id) + "-" + theme, [a], theme)
      verifyStyles(folder(a.id) + "-" + theme, [a])
      assert(result.client.length > 0)
    }
    const typeOnly = await consumer(
      dir,
      report,
      folder(a.id) + "-types",
      [],
      "theme",
      'import type * as Types from "' + a.pkg + '";export type Public=typeof Types'
    )
    assert.deepEqual(typeOnly, expected.theme)
  }
  if (hasTarget("charts") && hasTarget("forms")) {
    await consumer(
      all,
      report,
      "pair",
      addons.filter((a) => ["charts", "forms"].includes(a.id))
    )
  }
  if (hasTarget("markdown")) {
    for (const id of ["code", "markdown/math"]) {
      const selected = addons.filter((entry) => entry.id === "markdown" || entry.id === id)
      const name = "markdown-with-" + folder(id)
      await consumer(all, report, name, selected)
      verifyStyles(name, selected)
    }
  }
  if (hasTarget("diagrams")) {
    const selected = addons.filter((a) => ["diagrams", "markdown"].includes(a.id))
    await consumer(all, report, "markdown-with-diagrams", selected)
    verifyStyles("markdown-with-diagrams", selected)
    for (const name of ["diagrams-theme", "markdown-with-diagrams"]) {
      const ids = JSON.parse(read(join(report, name + "-client.json")))
        .flatMap((a) => a.ids)
        .map((id) => id.replaceAll("\\", "/"))
      const roots = new Set(
        ids
          .filter((id) => id.includes("/node_modules/mermaid/"))
          .map((id) => id.split("/node_modules/mermaid/")[0])
      )
      assert.equal(roots.size, 1, name + " Mermaid copies")
      assert.equal(
        ids.some((id) => id.includes("/node_modules/markdown-it/")),
        name === "markdown-with-diagrams"
      )
    }
  }
  await checkNuxt(core, report, [])
  const clientSize = (name) =>
    JSON.parse(read(join(report, name + "-client.json")))
      .filter((asset) => !asset.file.startsWith(".vite/"))
      .reduce((total, asset) => total + asset.brotli, 0)
  const base = clientSize("core-theme")
  if (hasTarget("tour")) assert(clientSize("tour-theme") - base <= 16000, "Tour exceeds 16 KB")
  if (hasTarget("flow") && hasTarget("flow/minimap")) {
    const flow = addons.filter((entry) => entry.group === "flow")
    await consumer(all, report, "flow-with-minimap", flow)
    verifyStyles("flow-with-minimap", flow)
    const editor = clientSize("flow-theme")
    const overview = clientSize("flow-with-minimap")
    assert(editor - base <= 90000, "Flow editor exceeds 90000 additional Brotli bytes")
    assert(overview - editor <= 6000, "Flow minimap exceeds 6000 additional Brotli bytes")
    assert(
      clientSize("flow-minimap-theme") - base <= 25000,
      "Standalone minimap exceeds 25000 additional Brotli bytes"
    )
  }
  if (hasTarget("media/cropper")) {
    await assert.rejects(
      consumer(core, report, "missing-cropper", [addons.find((a) => a.id === "media/cropper")]),
      /cropperjs/
    )
  }
  if (hasTarget("media")) {
    const mediaAll = addons.filter((entry) => entry.group === "media")
    await consumer(all, report, "media-all", mediaAll)
    verifyStyles("media-all", mediaAll)
    if (hasTarget("media/audio")) {
      assert(
        clientSize("media-audio-theme") - base <= 12000,
        "Media audio exceeds 12000 additional Brotli bytes"
      )
    }
    if (hasTarget("media/video")) {
      assert(
        clientSize("media-video-theme") - base <= 25000,
        "Media video exceeds 25000 additional Brotli bytes"
      )
    }
    assert(
      clientSize("media-theme") - base <= 30000,
      "Media shell exceeds 30000 additional Brotli bytes"
    )
    if (hasTarget("media/cropper")) {
      assert(
        clientSize("media-cropper-theme") - base <= 35000,
        "Media cropper exceeds 35000 additional Brotli bytes"
      )
    }
  }
  if (hasTarget("pdf")) {
    await assert.rejects(
      consumer(core, report, "missing-pdf", [addons.find((a) => a.id === "pdf")]),
      /pdfjs-dist/
    )
    const coreFiles = JSON.parse(read(join(report, "core-theme-client.json")))
    assert(
      coreFiles.every((asset) => !asset.file.includes("pdf.worker")),
      "PDF worker leaked into core bundle"
    )
    assert(
      clientSize("pdf-theme") - base <= 190000,
      "PDF viewer exceeds 190000 additional Brotli bytes"
    )
  }
  if (hasTarget("qr")) {
    await assert.rejects(
      consumer(core, report, "missing-qr", [addons.find((a) => a.id === "qr")]),
      /uqr/
    )
    assert(
      clientSize("qr-theme") - base <= 15000,
      "QR generator exceeds 15000 additional Brotli bytes"
    )
  }
  if (hasTarget("qr/scanner")) {
    assert(
      clientSize("qr-scanner-theme") - base <= 15000,
      "QR scanner exceeds 15000 additional Brotli bytes"
    )
  }
  if (hasTarget("qr/decoder")) {
    await assert.rejects(
      consumer(core, report, "missing-qr-decoder", [addons.find((a) => a.id === "qr/decoder")]),
      /jsqr/
    )
    assert(
      clientSize("qr-decoder-theme") - base <= 55000,
      "QR decoder exceeds 55000 additional Brotli bytes"
    )
  }
  if (hasTarget("gantt")) {
    assert(
      clientSize("gantt-theme") - base <= 25000,
      "Gantt chart exceeds 25000 additional Brotli bytes"
    )
  }
  if (hasTarget("3d")) {
    await assert.rejects(
      consumer(core, report, "missing-3d", [addons.find((a) => a.id === "3d")]),
      /@google\/model-viewer/
    )
    assert(
      clientSize("3d-theme") - base <= 330000,
      "3D viewer exceeds 330000 additional Brotli bytes"
    )
  }
  if (hasTarget("confetti")) {
    await assert.rejects(
      consumer(core, report, "missing-confetti", [addons.find((a) => a.id === "confetti")]),
      /canvas-confetti/
    )
    assert(
      clientSize("confetti-theme") - base <= 12000,
      "Confetti exceeds 12000 additional Brotli bytes"
    )
  }
  await checkNuxt(all, report, targetAddons)
}
const root = mkdtempSync(join(tmpdir(), "tact-p-"))
try {
  installFixtures(root, report, targetAddons)
  await run(root)
  console.log("Addon isolation verified. Reports:", report)
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 3 })
}
