import { chromium } from "@playwright/test"
import { spawn } from "node:child_process"
import { writeFileSync } from "node:fs"
import { resolve } from "node:path"

const CASES = [
  { id: "buttons-100", label: "TactButton ×100", count: 100 },
  { id: "inputs-50", label: "TactInput ×50", count: 50 },
  { id: "selects-30", label: "TactSelect ×30", count: 30 },
  { id: "datatable-100", label: "TactDataTable (100 rows)", count: 100 },
  { id: "virtual-scroll-5000", label: "TactScrollBlock (5,000 virtual rows)", count: 5000 },
  { id: "search-select-5000", label: "TactSearchSelect (5,000 options)", count: 5000 }
]

const args = process.argv.slice(2)
const readFlag = (name, fallback) => {
  const index = args.indexOf(name)
  return index !== -1 && args[index + 1] ? args[index + 1] : fallback
}
const rounds = Math.max(1, Number(readFlag("--rounds", "3")))
const outPath = readFlag("--out", "")
const port = Number(readFlag("--port", "4180"))
const url = `http://127.0.0.1:${port}/e2e.html?case=bench`

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

const waitForServer = async (targetUrl, timeoutMs = 20000) => {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(targetUrl)
      if (res.ok) return
    } catch {
      // server not ready yet
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Preview server did not start at ${targetUrl}`)
}

const preview = spawn(
  "pnpm",
  [
    "exec",
    "vite",
    "--config",
    "playground/vite.config.ts",
    "--host",
    "127.0.0.1",
    "--port",
    String(port),
    "--strictPort",
    "--bypass-lock"
  ],
  {
    cwd: resolve(import.meta.dirname, ".."),
    stdio: "ignore",
    shell: process.platform === "win32"
  }
)

try {
  await waitForServer(url)
  const browser = await chromium.launch({
    args: ["--js-flags=--expose-gc"]
  })

  const results = []
  try {
    for (const item of CASES) {
      const samples = []
      for (let round = 0; round < rounds; round++) {
        const context = await browser.newContext()
        const page = await context.newPage()
        await page.goto(url, { waitUntil: "networkidle" })
        const sample = await page.evaluate(async (caseId) => {
          const gc = () => {
            if (typeof window.gc === "function") {
              window.gc()
              window.gc()
            }
          }
          const heapKb = () => (performance.memory ? performance.memory.usedJSHeapSize / 1024 : 0)
          const raf2 = () =>
            new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))

          // Warm-up settle
          gc()
          const nodesBefore = document.getElementsByTagName("*").length
          const heapBefore = heapKb()

          const t0 = performance.now()
          window.__tactBench.setCase(caseId)
          await raf2()
          void document.body.offsetHeight
          const mountMs = performance.now() - t0

          const domNodes = document.getElementsByTagName("*").length - nodesBefore
          gc()
          const heapDeltaKb = Math.max(0, heapKb() - heapBefore)

          window.__tactBench.setCase(null)
          await raf2()
          gc()
          const afterUnmountKb = Math.max(0, heapKb() - heapBefore)
          const leakedNodes = document.getElementsByTagName("*").length - nodesBefore

          return { mountMs, domNodes, heapDeltaKb, afterUnmountKb, leakedNodes }
        }, item.id)
        samples.push(sample)
        await context.close()
      }

      results.push({
        id: item.id,
        label: item.label,
        count: item.count,
        mountMs: Number(median(samples.map((s) => s.mountMs)).toFixed(2)),
        domNodes: Math.round(median(samples.map((s) => s.domNodes))),
        heapDeltaKb: Number(median(samples.map((s) => s.heapDeltaKb)).toFixed(1)),
        afterUnmountKb: Number(median(samples.map((s) => s.afterUnmountKb)).toFixed(1)),
        leakedNodes: Math.round(median(samples.map((s) => s.leakedNodes)))
      })
    }
  } finally {
    await browser.close()
  }

  const lines = [
    `# TactUI Browser Benchmark (${rounds} rounds median)`,
    "",
    "| Scenario | Mount (ms) | DOM nodes | Heap delta (KB) | After unmount (KB) | Leaked nodes |",
    "| --- | ---: | ---: | ---: | ---: | ---: |",
    ...results.map(
      (r) =>
        `| ${r.label} | ${r.mountMs} | ${r.domNodes} | ${r.heapDeltaKb} | ${r.afterUnmountKb} | ${r.leakedNodes} |`
    )
  ]
  const markdown = lines.join("\n") + "\n"
  console.log("\n" + markdown)

  if (outPath) {
    writeFileSync(
      outPath,
      JSON.stringify({ rounds, timestamp: new Date().toISOString(), results }, null, 2)
    )
    const mdPath = outPath.replace(/\.json$/i, "") + ".md"
    writeFileSync(mdPath, markdown)
    console.log(`Saved ${outPath} and ${mdPath}`)
  }
} finally {
  preview.kill()
}
