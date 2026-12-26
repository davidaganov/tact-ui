const rawFiles = import.meta.glob<string>("../../src/**/*.{vue,ts}", {
  query: "?raw",
  import: "default"
})

const normalizedMap = new Map<string, () => Promise<string>>()
for (const [key, loader] of Object.entries(rawFiles)) {
  const normalized = key.replace(/^(\.\.\/)+/, "")
  normalizedMap.set(normalized, loader)
}

export interface SourceDependency {
  path: string
  label: string
  isConfig: boolean
}

const resolveRelativePath = (fromFile: string, specifier: string): string | null => {
  const baseParts = fromFile.split("/").slice(0, -1)
  for (const part of specifier.split("/")) {
    if (!part || part === ".") continue
    if (part === "..") baseParts.pop()
    else baseParts.push(part)
  }
  const base = baseParts.join("/")
  const candidates = [base, `${base}.ts`, `${base}.vue`, `${base}/index.ts`]
  return candidates.find((candidate) => normalizedMap.has(candidate)) ?? null
}

export const findComponentSourcePath = (name: string): string | null => {
  for (const path of normalizedMap.keys()) {
    if (path.startsWith("src/components/") && path.endsWith(`/${name}.vue`)) {
      return path
    }
  }
  return null
}

export const loadSourceFile = async (path: string): Promise<string> => {
  const loader = normalizedMap.get(path)
  return loader ? await loader() : ""
}

export const extractSourceDependencies = (fromFile: string, code: string): SourceDependency[] => {
  const seen = new Set<string>()
  const deps: SourceDependency[] = []
  const regex = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["'](\.\.?\/[^"']+)["']/g

  for (const match of code.matchAll(regex)) {
    const specifier = match[1]
    if (!specifier) continue
    const resolved = resolveRelativePath(fromFile, specifier)
    if (!resolved || seen.has(resolved)) continue
    seen.add(resolved)
    deps.push({
      path: resolved,
      label: resolved.replace(/^src\//, ""),
      isConfig: resolved.endsWith("/useUiKitConfig.ts")
    })
  }
  return deps
}
