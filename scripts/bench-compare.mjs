import { readFileSync } from "node:fs"

const [beforePath, afterPath] = process.argv.slice(2)
if (!beforePath || !afterPath) {
  console.error("Usage: pnpm bench:compare <before.json> <after.json>")
  process.exit(1)
}

const before = JSON.parse(readFileSync(beforePath, "utf8"))
const after = JSON.parse(readFileSync(afterPath, "utf8"))
const beforeMap = new Map(before.results.map((r) => [r.id, r]))

const formatDelta = (prev, next, unit = "") => {
  const diff = next - prev
  const sign = diff > 0 ? "+" : ""
  const pct = prev > 0 ? ` (${sign}${((diff / prev) * 100).toFixed(1)}%)` : ""
  return `${prev}${unit} -> ${next}${unit} (${sign}${diff.toFixed(1)}${unit}${pct})`
}

console.log("| Scenario | Mount (ms) | Heap delta (KB) | After unmount (KB) | Leaked nodes |")
console.log("| --- | --- | --- | --- | --- |")

for (const next of after.results) {
  const prev = beforeMap.get(next.id)
  if (!prev) {
    console.log(
      `| ${next.label} | ${next.mountMs} (new) | ${next.heapDeltaKb} | ${next.afterUnmountKb} | ${next.leakedNodes} |`
    )
    continue
  }
  console.log(
    `| ${next.label} | ${formatDelta(prev.mountMs, next.mountMs)} | ${formatDelta(prev.heapDeltaKb, next.heapDeltaKb)} | ${formatDelta(prev.afterUnmountKb, next.afterUnmountKb)} | ${prev.leakedNodes} -> ${next.leakedNodes} |`
  )
}
