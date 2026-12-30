import { formatHex, parse } from "culori"

const FALLBACK_COLORS = ["#2563eb", "#0d9488", "#f59e0b", "#ec4899"]

export const toHexColor = (value: string | null | undefined): string | null => {
  if (!value) return null
  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = parse(trimmed)
  if (!parsed) return null
  const hex = formatHex(parsed)
  return hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : null
}

/**
 * Resolves theme palette colors (`--ui-primary`, `--ui-secondary`, `--ui-success`, `--ui-warning`)
 * from the nearest TactProvider element at the moment confetti fires, converting OKLCH/CSS colors
 * into `#rrggbb` hex strings supported by `canvas-confetti`.
 */
export const resolveProviderConfettiColors = (
  element: HTMLElement | null | undefined,
  explicitColors?: readonly string[]
): string[] => {
  if (explicitColors?.length) {
    const converted = explicitColors
      .map((c) => toHexColor(c))
      .filter((c): c is string => Boolean(c))
    if (converted.length) return converted
  }
  if (typeof window === "undefined" || typeof document === "undefined" || !element) {
    return [...FALLBACK_COLORS]
  }

  const tokens = ["--ui-primary", "--ui-secondary", "--ui-success", "--ui-warning", "--ui-info"]
  const resolved: string[] = []
  const probe = document.createElement("span")
  probe.style.position = "absolute"
  probe.style.visibility = "hidden"
  probe.style.pointerEvents = "none"
  element.appendChild(probe)

  try {
    for (const token of tokens) {
      probe.style.color = ""
      probe.style.color = `var(${token})`
      const hex =
        toHexColor(getComputedStyle(probe).color) ??
        toHexColor(getComputedStyle(element).getPropertyValue(token))
      if (hex && !resolved.includes(hex)) resolved.push(hex)
    }
  } finally {
    probe.remove()
  }

  return resolved.length ? resolved : [...FALLBACK_COLORS]
}

export const normalizeConfettiOrigin = (
  origin?: Partial<{ x: number; y: number }>
): { x: number; y: number } => ({
  x: Math.max(0, Math.min(1, Number.isFinite(origin?.x) ? (origin?.x as number) : 0.5)),
  y: Math.max(0, Math.min(1, Number.isFinite(origin?.y) ? (origin?.y as number) : 0.6))
})

export const clampParticleCount = (count: number | undefined, maxParticles = 240): number => {
  const value = Number.isFinite(count) ? Math.round(count as number) : 70
  return Math.max(1, Math.min(maxParticles, value))
}

export const durationToTicks = (durationMs: number | undefined, maxDurationMs = 5000): number => {
  const clamped = Math.max(
    300,
    Math.min(maxDurationMs, Number.isFinite(durationMs) ? (durationMs as number) : 2400)
  )
  return Math.max(20, Math.round((clamped / 1000) * 60))
}
