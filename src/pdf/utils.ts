import type { PdfErrorCode, PdfRotation, PdfSearchMatch, PdfZoomMode } from "./types"

export const normalizeRotation = (degrees: number): PdfRotation => {
  const normalized = (((Math.round(degrees / 90) * 90) % 360) + 360) % 360
  if (normalized === 90 || normalized === 180 || normalized === 270) return normalized
  return 0
}

export const clampScale = (scale: number, min = 0.25, max = 4): number => {
  if (!Number.isFinite(scale) || scale <= 0) return 1
  return Number(Math.max(min, Math.min(max, scale)).toFixed(3))
}

export interface ComputePageScaleOptions {
  mode: PdfZoomMode
  scale: number
  pageWidth: number
  pageHeight: number
  containerWidth: number
  containerHeight: number
  padding?: number
}

export const computePageScale = (options: ComputePageScaleOptions): number => {
  const {
    mode,
    scale,
    pageWidth,
    pageHeight,
    containerWidth,
    containerHeight,
    padding = 32
  } = options
  if (pageWidth <= 0 || pageHeight <= 0) return clampScale(scale)
  if (mode === "percent") return clampScale(scale)

  const availW = Math.max(120, containerWidth - padding)
  const availH = Math.max(120, containerHeight - padding)

  if (mode === "fit-width") {
    return clampScale(availW / pageWidth)
  }
  return clampScale(Math.min(availW / pageWidth, availH / pageHeight))
}

export const clampCanvasScale = (
  viewportWidth: number,
  viewportHeight: number,
  dpr: number,
  maxCanvasPixels: number
): number => {
  const safeDpr = Math.max(1, Math.min(3, Number.isFinite(dpr) ? dpr : 1))
  const area = Math.max(1, viewportWidth * viewportHeight)
  const limit = Math.max(65536, maxCanvasPixels)
  const maxScale = Math.sqrt(limit / area)
  return Math.max(0.5, Math.min(safeDpr, maxScale))
}

export const computeVisiblePageWindow = (
  currentPage: number,
  totalPages: number,
  buffer = 1
): number[] => {
  if (totalPages <= 0) return []
  const page = Math.max(1, Math.min(totalPages, Math.floor(currentPage)))
  const start = Math.max(1, page - Math.max(0, buffer))
  const end = Math.min(totalPages, page + Math.max(0, buffer))
  const pages: number[] = []
  for (let i = start; i <= end; i++) pages.push(i)
  return pages
}

export const prunePageCache = <T>(
  cache: Map<number, T>,
  keepPages: ReadonlySet<number>,
  maxCachedPages: number
): number[] => {
  const limit = Math.max(1, maxCachedPages)
  const evicted: number[] = []
  if (cache.size <= limit) return evicted

  for (const key of cache.keys()) {
    if (cache.size <= limit) break
    if (keepPages.has(key)) continue
    cache.delete(key)
    evicted.push(key)
  }
  return evicted
}

export const searchPagesText = (
  pageTexts: ReadonlyMap<number, string>,
  query: string
): PdfSearchMatch[] => {
  const needle = query.trim().toLocaleLowerCase()
  if (!needle) return []
  const matches: PdfSearchMatch[] = []
  const pages = [...pageTexts.keys()].sort((a, b) => a - b)
  for (const page of pages) {
    const haystack = (pageTexts.get(page) ?? "").toLocaleLowerCase()
    let pos = 0
    while (pos <= haystack.length - needle.length) {
      const idx = haystack.indexOf(needle, pos)
      if (idx === -1) break
      matches.push({ page, index: idx, length: needle.length })
      pos = idx + Math.max(1, needle.length)
    }
  }
  return matches
}

export const resolvePdfErrorCode = (err: unknown, hasWorkerUrl: boolean): PdfErrorCode => {
  const name = err instanceof Error ? err.name : ""
  const msg = (err instanceof Error ? err.message : String(err ?? "")).toLowerCase()

  if (name === "PasswordException") return "password"
  if (name === "InvalidPDFException" || msg.includes("invalid pdf")) return "invalid-pdf"
  if (msg.includes("empty") || msg.includes("zero bytes")) return "empty"
  if (
    msg.includes("worker") ||
    msg.includes("globalworkeroptions") ||
    (!hasWorkerUrl && msg.includes("fake worker"))
  ) {
    return "missing-worker"
  }
  if (msg.includes("cors") || msg.includes("access-control-allow-origin")) return "cors"
  if (
    name === "MissingPDFException" ||
    name === "UnexpectedResponseException" ||
    msg.includes("network") ||
    msg.includes("fetch")
  ) {
    return "network"
  }
  return "unknown"
}
