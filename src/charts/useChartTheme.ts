import { formatHex, parse } from "culori"
import { onActivated, onBeforeUnmount, onMounted, ref, type Ref } from "vue"
import type { ChartColorRole, ChartThemePalette } from "./types"

const DEFAULT_PALETTE: ChartThemePalette = {
  primary: "#3b82f6",
  secondary: "#10b981",
  success: "#16a34a",
  warning: "#d97706",
  danger: "#dc2626",
  info: "#0284c7",
  surface: "#ffffff",
  border: "#e4e4e7",
  fg: "#18181b",
  muted: "#71717a",
  fontFamily: "system-ui, sans-serif",
  tooltipRadius: 8
}

function toHexViaCanvas(color: string): string | null {
  if (typeof document === "undefined") return null
  try {
    const canvas = document.createElement("canvas")
    canvas.width = 1
    canvas.height = 1
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data
    const hex = (n: number | undefined) => (n ?? 0).toString(16).padStart(2, "0")
    return `#${hex(r)}${hex(g)}${hex(b)}`
  } catch {
    return null
  }
}

function resolveColorFromDom(host: HTMLElement, token: string, fallback: string): string {
  if (typeof document === "undefined") return fallback
  const probe = document.createElement("span")
  probe.style.position = "absolute"
  probe.style.visibility = "hidden"
  probe.style.pointerEvents = "none"
  probe.style.color = `var(${token})`
  host.appendChild(probe)
  const computed = getComputedStyle(probe).color
  probe.remove()
  if (!computed) return fallback
  const parsed = parse(computed)
  if (parsed) {
    const hex = formatHex(parsed)
    if (hex) return hex
  }
  return toHexViaCanvas(computed) ?? fallback
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const parsed = parse(hex)
  if (!parsed) return hex
  const normalized = formatHex(parsed) ?? hex
  const r = Number.parseInt(normalized.slice(1, 3), 16)
  const g = Number.parseInt(normalized.slice(3, 5), 16)
  const b = Number.parseInt(normalized.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** The text color that is easier to read on a color */
export function contrastOnColor(hex: string): "#ffffff" | "#0f172a" {
  const parsed = parse(hex)
  const normalized = parsed ? (formatHex(parsed) ?? hex) : hex
  if (!/^#[0-9a-f]{6}$/i.test(normalized)) return "#ffffff"
  const toLinear = (channel: number) => {
    const c = channel / 255
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
  }
  const r = toLinear(Number.parseInt(normalized.slice(1, 3), 16))
  const g = toLinear(Number.parseInt(normalized.slice(3, 5), 16))
  const b = toLinear(Number.parseInt(normalized.slice(5, 7), 16))
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b
  // Both colors have the same contrast here
  return luminance > 0.2 ? "#0f172a" : "#ffffff"
}

export function resolveSeriesColor(
  color: ChartColorRole | string | undefined,
  index: number,
  palette: ChartThemePalette
): string {
  const order: readonly ChartColorRole[] = [
    "primary",
    "secondary",
    "info",
    "warning",
    "success",
    "danger"
  ]
  if (!color) return palette[order[index % order.length]!]
  if (color in palette) return palette[color as ChartColorRole]
  return color
}

export function useChartTheme(hostRef: Ref<HTMLElement | null>) {
  const palette = ref<ChartThemePalette>({ ...DEFAULT_PALETTE })
  let observer: MutationObserver | null = null
  let frame = 0

  const readPalette = () => {
    const host = hostRef.value
    if (!host || typeof window === "undefined") return
    const cs = getComputedStyle(host)
    const radiusRaw = Number.parseFloat(cs.getPropertyValue("--ui-dropdown-radius"))
    const next: ChartThemePalette = {
      primary: resolveColorFromDom(host, "--ui-primary", DEFAULT_PALETTE.primary),
      secondary: resolveColorFromDom(host, "--ui-secondary", DEFAULT_PALETTE.secondary),
      success: resolveColorFromDom(host, "--ui-success", DEFAULT_PALETTE.success),
      warning: resolveColorFromDom(host, "--ui-warning", DEFAULT_PALETTE.warning),
      danger: resolveColorFromDom(host, "--ui-danger", DEFAULT_PALETTE.danger),
      info: resolveColorFromDom(host, "--ui-info", DEFAULT_PALETTE.info),
      surface: resolveColorFromDom(host, "--ui-surface", DEFAULT_PALETTE.surface),
      border: resolveColorFromDom(host, "--ui-border-200", DEFAULT_PALETTE.border),
      fg: resolveColorFromDom(host, "--ui-fg", DEFAULT_PALETTE.fg),
      muted: resolveColorFromDom(host, "--ui-fg-500", DEFAULT_PALETTE.muted),
      fontFamily: cs.fontFamily || DEFAULT_PALETTE.fontFamily,
      tooltipRadius: Number.isFinite(radiusRaw) ? radiusRaw : DEFAULT_PALETTE.tooltipRadius
    }
    // The same colors again would redraw the chart and end its first animation at once
    const keys = Object.keys(next) as (keyof ChartThemePalette)[]
    if (keys.some((key) => next[key] !== palette.value[key])) palette.value = next
  }

  const scheduleRead = () => {
    if (typeof window === "undefined") return
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(readPalette)
  }

  const observeAncestors = () => {
    observer?.disconnect()
    if (typeof MutationObserver === "undefined" || !hostRef.value) return
    observer = new MutationObserver(scheduleRead)
    const opts: MutationObserverInit = {
      attributes: true,
      attributeFilter: ["style", "class", "data-theme", "data-ui-scope"]
    }
    let current: HTMLElement | null = hostRef.value.parentElement
    while (current) {
      if (
        current.hasAttribute("data-ui-scope") ||
        current.hasAttribute("data-theme") ||
        current === document.body ||
        current === document.documentElement
      ) {
        observer.observe(current, opts)
      }
      current = current.parentElement
    }
    observer.observe(document.documentElement, opts)
  }

  onMounted(() => {
    readPalette()
    observeAncestors()
    scheduleRead()
  })

  onActivated(() => {
    readPalette()
    observeAncestors()
    scheduleRead()
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    observer?.disconnect()
    observer = null
  })

  return { palette, refreshPalette: readPalette }
}
