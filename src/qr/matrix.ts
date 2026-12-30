import { encode } from "uqr"
import type { QrErrorCorrectionLevel, QrMatrix } from "./types"

const MIN_QUIET_ZONE = 4

export const resolveEffectiveLevel = (
  level: QrErrorCorrectionLevel,
  hasLogo: boolean
): QrErrorCorrectionLevel => (hasLogo ? "H" : level)

export const resolveQuietZone = (quietZone: number): number =>
  Math.max(MIN_QUIET_ZONE, Math.floor(Number.isFinite(quietZone) ? quietZone : MIN_QUIET_ZONE))

export const computeIntegerPngScale = (targetSize: number, moduleCount: number): number => {
  if (moduleCount <= 0) return 1
  return Math.max(1, Math.ceil(Math.max(64, targetSize) / moduleCount))
}

export const buildQrMatrix = (
  value: string,
  options: { level?: QrErrorCorrectionLevel; quietZone?: number; hasLogo?: boolean } = {}
): QrMatrix => {
  const effectiveLevel = resolveEffectiveLevel(options.level ?? "M", Boolean(options.hasLogo))
  const quietZone = resolveQuietZone(options.quietZone ?? MIN_QUIET_ZONE)
  const result = encode(value, { ecc: effectiveLevel, border: quietZone })
  return {
    size: result.size,
    quietZone,
    effectiveLevel,
    data: result.data
  }
}

export const buildQrSvgPath = (matrix: QrMatrix): string => {
  const segments: string[] = []
  for (let y = 0; y < matrix.size; y++) {
    const row = matrix.data[y]
    if (!row) continue
    let x = 0
    while (x < matrix.size) {
      if (!row[x]) {
        x += 1
        continue
      }
      const start = x
      while (x < matrix.size && row[x]) x += 1
      const run = x - start
      segments.push(`M${start} ${y}h${run}v1h-${run}z`)
    }
  }
  return segments.join("")
}

export const renderQrSvgString = (
  matrix: QrMatrix,
  options: {
    size?: number
    foreground?: string
    background?: string
    logo?: string
    logoSizeRatio?: number
  } = {}
): string => {
  const px = Math.max(64, Math.round(options.size ?? 200))
  const fg = options.foreground ?? "#111827"
  const bg = options.background ?? "#ffffff"
  const path = buildQrSvgPath(matrix)
  let logoMarkup = ""

  if (options.logo) {
    const ratio = Math.max(0.1, Math.min(0.26, options.logoSizeRatio ?? 0.2))
    const logoUnits = Math.round(matrix.size * ratio * 100) / 100
    const padUnits = Math.max(0.6, logoUnits * 0.14)
    const boxUnits = logoUnits + padUnits * 2
    const boxOffset = (matrix.size - boxUnits) / 2
    const logoOffset = (matrix.size - logoUnits) / 2
    const safeHref = options.logo.replaceAll('"', "&quot;")
    logoMarkup = `<rect x="${boxOffset}" y="${boxOffset}" width="${boxUnits}" height="${boxUnits}" rx="1.2" fill="${bg}"/><image href="${safeHref}" x="${logoOffset}" y="${logoOffset}" width="${logoUnits}" height="${logoUnits}" preserveAspectRatio="xMidYMid slice"/>`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="0 0 ${matrix.size} ${matrix.size}" shape-rendering="crispEdges"><rect width="${matrix.size}" height="${matrix.size}" fill="${bg}"/><path d="${path}" fill="${fg}"/>${logoMarkup}</svg>`
}

export const renderQrToRgba = (
  matrix: QrMatrix,
  targetSize: number
): { data: Uint8ClampedArray; width: number; height: number; moduleScale: number } => {
  const moduleScale = computeIntegerPngScale(targetSize, matrix.size)
  const width = matrix.size * moduleScale
  const height = width
  const data = new Uint8ClampedArray(width * height * 4)

  for (let my = 0; my < matrix.size; my++) {
    const row = matrix.data[my]
    for (let mx = 0; mx < matrix.size; mx++) {
      const dark = Boolean(row?.[mx])
      const shade = dark ? 17 : 255
      const g = dark ? 24 : 255
      const b = dark ? 39 : 255
      for (let py = 0; py < moduleScale; py++) {
        const y = my * moduleScale + py
        for (let px = 0; px < moduleScale; px++) {
          const x = mx * moduleScale + px
          const idx = (y * width + x) * 4
          data[idx] = shade
          data[idx + 1] = g
          data[idx + 2] = b
          data[idx + 3] = 255
        }
      }
    }
  }
  return { data, width, height, moduleScale }
}
