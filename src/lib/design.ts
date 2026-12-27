import { formatHex, oklch } from "culori"
import type { UiDesign, UiMotion, UiPreset, UiTheme, UiThemeOptions, UiTypography } from "../types"

export const fontPresets: Record<UiTypography, [string, string]> = {
  system: ["system-ui", "system-ui"],
  modern: ["Geist Variable", "Geist Variable"],
  clean: ["Inter Variable", "Inter Variable"],
  geometric: ["Manrope Variable", "Manrope Variable"],
  friendly: ["Nunito Sans Variable", "Nunito Sans Variable"],
  editorial: ["Playfair Display Variable", "DM Sans Variable"],
  technical: ["Space Grotesk Variable", "Inter Variable"],
  minimal: ["DM Sans Variable", "DM Sans Variable"],
  expressive: ["Unbounded Variable", "Onest Variable"]
}
export const motionPresets: Record<UiMotion, { duration: number; ease: string }> = {
  instant: { duration: 0, ease: "linear" },
  snappy: { duration: 110, ease: "ease-out" },
  smooth: { duration: 190, ease: "cubic-bezier(.2,.8,.2,1)" },
  spring: { duration: 320, ease: "cubic-bezier(.2,1.45,.45,1)" },
  expressive: { duration: 420, ease: "cubic-bezier(.16,1.6,.3,1)" }
}
const defaults: Record<UiPreset, [UiTypography, UiMotion]> = {
  minimal: ["minimal", "snappy"],
  soft: ["friendly", "smooth"],
  glass: ["geometric", "smooth"],
  bold: ["technical", "spring"],
  studio: ["modern", "expressive"],
  terminal: ["technical", "instant"],
  native: ["expressive", "spring"],
  luxury: ["editorial", "smooth"],
  cockpit: ["clean", "snappy"],
  win95: ["system", "instant"],
  web3: ["expressive", "expressive"],
  neuroslop: ["technical", "expressive"]
}

const presetDesign: Partial<Record<UiPreset, UiThemeOptions>> = {
  studio: { motion: { hover: "lift" }, background: { style: "glow" } },
  terminal: { background: { style: "grid" } },
  bold: { surface: { borderWidth: 2 } },
  glass: { surface: { blur: 22, opacity: 0.58 }, background: { style: "glow", intensity: 0.28 } },
  native: {
    typography: { tabular: true },
    motion: { dialog: "slide" },
    background: { style: "gradient" }
  },
  luxury: {
    typography: { headingWeight: 600, tracking: 0.01, lineHeight: 1.55 },
    motion: { speed: 0.8 },
    background: { style: "gradient", intensity: 0.1 },
    icons: { strokeWidth: 1.4 },
    saturation: 0.8
  },
  cockpit: {
    typography: { headingWeight: 600, tabular: true },
    surface: { style: "outlined" },
    icons: { strokeWidth: 1.75 },
    saturation: 0.85
  },
  win95: {
    typography: { tracking: 0 },
    surface: { borderWidth: 1 },
    icons: { strokeWidth: 2 },
    colors: { secondary: "#008080" },
    darkColors: { secondary: "#2dd4bf" },
    saturation: 0.9
  },
  web3: {
    typography: { headingWeight: 800, tracking: -0.02, tabular: true },
    motion: { hover: "lift", page: "slide" },
    surface: { style: "outlined" },
    background: { style: "grid", intensity: 0.34 },
    icons: { style: "duotone", strokeWidth: 2, scale: 1.05 },
    colors: { secondary: "#6d28d9", success: "#047857", info: "#0369a1" },
    darkColors: { secondary: "#d8b4fe", success: "#4ade80", info: "#22d3ee" },
    saturation: 1.5
  },
  neuroslop: {
    typography: { headingWeight: 800, tracking: -0.03 },
    motion: { hover: "scale", dropdown: "scale", page: "slide" },
    surface: { blur: 24, opacity: 0.62 },
    background: { style: "glow", intensity: 0.42 },
    icons: { style: "duotone", strokeWidth: 2, scale: 1.1 },
    colors: {
      secondary: "#a21caf",
      success: "#047857",
      warning: "#b45309",
      danger: "#dc2626",
      info: "#0369a1"
    },
    darkColors: {
      secondary: "#f0abfc",
      success: "#34d399",
      warning: "#fbbf24",
      danger: "#fda4af",
      info: "#38bdf8"
    },
    saturation: 1.35
  }
}
export const validHex = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
const palette = (values: Record<string, string> = {}) =>
  Object.fromEntries(
    Object.entries(values)
      .filter(
        ([name, value]) =>
          /^[a-z][a-z0-9-]{0,30}$/.test(name) &&
          validHex(value) &&
          !["bg", "surface", "fg", "border", "neutral", "gray"].includes(name)
      )
      .slice(0, 30)
  )
const clamp = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min
/** Drops empty values, so that they fall back to the defaults instead of replacing them. */
export const definedValues = <T extends object>(values: T | undefined) =>
  Object.fromEntries(
    Object.entries(values ?? {}).filter(([, value]) => value !== undefined && !Number.isNaN(value))
  ) as Partial<T>
export const resolveDesign = (preset: UiPreset, options: UiThemeOptions): UiDesign => {
  const [type, movement] = defaults[preset]
  const base = presetDesign[preset]
  const colors = palette({ ...base?.colors, ...options.colors })
  delete colors.primary
  return {
    typography: {
      preset: type,
      adaptive: false,
      scale: 1,
      headingWeight: 700,
      bodyWeight: 400,
      tracking: -0.02,
      lineHeight: 1.5,
      tabular: false,
      ...base?.typography,
      ...definedValues(options.typography)
    },
    motion: {
      preset: movement,
      speed: 1,
      hover: "none",
      press: "scale",
      dialog: "scale",
      dropdown: "slide",
      page: "fade",
      ...base?.motion,
      ...definedValues(options.motion)
    },
    surface: {
      style: "auto",
      contrast: "subtle",
      borderWidth: 1,
      borderStyle: "solid",
      blur: 18,
      opacity: 0.68,
      ...base?.surface,
      ...definedValues(options.surface)
    },
    background: {
      style: "solid",
      intensity: 0.12,
      ...base?.background,
      ...definedValues(options.background)
    },
    icons: {
      strokeWidth: 1.8,
      scale: 1,
      style: "outline",
      ...base?.icons,
      ...definedValues(options.icons)
    },
    shape: { ...base?.shape, ...options.shape },
    colors,
    darkColors: palette({ ...base?.darkColors, ...options.darkColors }),
    saturation: clamp(options.saturation ?? base?.saturation ?? 1, 0, 2)
  }
}

export const colorSteps = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const
const lightness = [0.975, 0.94, 0.88, 0.8, 0.71, 0.605, 0.52, 0.435, 0.36, 0.285, 0.205]
const colorScaleCache = new Map<string, string[]>()
export const colorScale = (hex: string, saturation = 1) => {
  const safeHex = validHex(hex) ? hex.toLowerCase() : "#7251b5"
  const safeSat = clamp(saturation, 0, 2)
  const key = `${safeHex}:${safeSat}`
  const cached = colorScaleCache.get(key)
  if (cached) return cached
  const color = oklch(safeHex)!
  const scale = colorSteps.map((_, i) =>
    formatHex({
      mode: "oklch",
      l: lightness[i],
      c:
        Math.min(0.235, color.c * safeSat) *
        [0.09, 0.22, 0.44, 0.68, 0.88, 1, 1, 0.9, 0.76, 0.56, 0.36][i],
      h: color.h ?? 0
    })
  )
  if (colorScaleCache.size >= 256) colorScaleCache.clear()
  colorScaleCache.set(key, scale)
  return scale
}
export const semanticColors = {
  secondary: "#0f766e",
  success: "#15803d",
  warning: "#b45309",
  danger: "#dc3545",
  info: "#1d6fc2"
}
export const darkDefaults = {
  secondary: "#2dd4bf",
  success: "#73cf78",
  warning: "#ffa726",
  danger: "#dc3545",
  info: "#68b8fc"
}
const hexLuminance = (hex: string) => {
  const ch = (start: number) => {
    const v = parseInt(hex.slice(start, start + 2), 16) / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * ch(1) + 0.7152 * ch(3) + 0.0722 * ch(5)
}
const hexContrast = (a: string, b: string) => {
  const x = hexLuminance(a)
  const y = hexLuminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
const apcaY = (hex: string) => {
  const ch = (start: number) => (parseInt(hex.slice(start, start + 2), 16) / 255) ** 2.4
  const y = 0.2126729 * ch(1) + 0.7151522 * ch(3) + 0.072175 * ch(5)
  return y < 0.022 ? y + (0.022 - y) ** 1.414 : y
}
const apcaContrast = (textHex: string, bgHex: string) => {
  const yTxt = apcaY(textHex)
  const yBg = apcaY(bgHex)
  if (Math.abs(yBg - yTxt) < 0.0005) return 0
  if (yBg > yTxt) {
    const s = (yBg ** 0.56 - yTxt ** 0.57) * 1.14
    return s < 0.1 ? 0 : (s - 0.027) * 100
  }
  const s = (yBg ** 0.65 - yTxt ** 0.62) * 1.14
  return s > -0.1 ? 0 : Math.abs((s + 0.027) * 100)
}
export const autoDarkTone = (hex: string) => {
  if (!validHex(hex)) return hex
  const refDark = "#2c2317"
  const currentFg = hexContrast(hex, "#ffffff") >= 4.5 ? "#ffffff" : "#000000"
  if (hexContrast(hex, refDark) >= 3.2 && apcaContrast(currentFg, hex) >= 58) return hex
  const base = oklch(hex)
  if (!base) return hex
  for (let l = base.l + 0.02; l <= 0.85; l += 0.015) {
    const candidate = formatHex({ mode: "oklch", l, c: base.c, h: base.h ?? 0 })
    const fg = hexContrast(candidate, "#ffffff") >= 4.5 ? "#ffffff" : "#000000"
    if (
      hexContrast(candidate, refDark) >= 3.2 &&
      hexContrast(candidate, fg) >= 4.5 &&
      apcaContrast(fg, candidate) >= 58
    ) {
      return candidate
    }
  }
  return hex
}
const genericFont = /^(?:ui-)?(?:system-ui|serif|sans-serif|monospace|rounded|cursive|fantasy)$/
// Family names are quoted: "Exo 2" or "Source Sans 3" are invalid CSS without quotes
const safeFont = (value: string | undefined, fallback: string) => {
  const name = value && /^[\w -]{1,60}$/.test(value) ? value : fallback
  return genericFont.test(name) ? name : `"${name}"`
}
const radius = {
  none: "0px",
  sm: "4px",
  md: "8px",
  lg: "14px",
  xl: "20px",
  full: "9999px",
  pill: "9999px",
  circle: "50%"
}
export const designTokens = (theme: UiTheme, foreground: (hex: string) => string) => {
  const { typography: t, motion: m, surface: s, background: b, icons, shape } = theme
  const [display, body] = Object.hasOwn(fontPresets, t.preset)
    ? fontPresets[t.preset]
    : fontPresets.system
  const animation = Object.hasOwn(motionPresets, m.preset)
    ? motionPresets[m.preset]
    : motionPresets.smooth
  const duration = Math.round(animation.duration / clamp(m.speed, 0.25, 3))
  const intensity = clamp(b.intensity, 0, 1)
  const wash =
    "color-mix(in srgb,var(--ui-primary) " + Math.round(intensity * 100) + "%,transparent)"
  const secondaryWash =
    "color-mix(in srgb,var(--ui-secondary) " + Math.round(intensity * 85) + "%,transparent)"
  const infoWash =
    "color-mix(in srgb,var(--ui-info) " + Math.round(intensity * 70) + "%,transparent)"
  const slop = theme.preset === "neuroslop"
  const glass = s.style === "glass" || (s.style === "auto" && (theme.preset === "glass" || slop))
  const backgrounds = {
    solid: "none",
    gradient: slop
      ? "linear-gradient(135deg," + wash + "," + secondaryWash + " 52%," + infoWash + ")"
      : "linear-gradient(145deg," + wash + ",transparent 72%)",
    glow: slop
      ? "radial-gradient(ellipse 68% 58% at 10% 6%," +
        wash +
        ",transparent 64%),radial-gradient(ellipse 58% 54% at 90% 14%," +
        secondaryWash +
        ",transparent 62%),radial-gradient(ellipse 64% 58% at 50% 98%," +
        infoWash +
        ",transparent 66%)"
      : glass
        ? "radial-gradient(ellipse 65% 55% at 12% 8%," +
          wash +
          ",transparent 68%),radial-gradient(ellipse 55% 50% at 88% 18%," +
          secondaryWash +
          ",transparent 65%),radial-gradient(ellipse 60% 55% at 50% 96%," +
          infoWash +
          ",transparent 70%)"
        : "radial-gradient(ellipse at 60% 0%," + wash + ",transparent 65%)",
    dots: "radial-gradient(" + wash + " 1px,transparent 1.3px)",
    grid:
      "linear-gradient(" +
      wash +
      " 1px,transparent 1px),linear-gradient(90deg," +
      wash +
      " 1px,transparent 1px)",
    noise:
      "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.84' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Cpath fill='%23000' opacity='" +
      intensity +
      "' filter='url(%23n)' d='M0 0h160v160H0z'/%3E%3C/svg%3E\")"
  }
  const outlined =
    s.style === "outlined" ||
    s.style === "contrast" ||
    glass ||
    (s.style === "auto" &&
      (theme.elevation === "flat" || theme.preset === "bold" || theme.preset === "win95"))
  const border =
    s.style === "contrast" || theme.preset === "bold"
      ? "var(--ui-fg)"
      : slop
        ? "light-dark(rgb(124 58 237 / 0.28), rgb(192 132 252 / 0.32))"
        : glass
          ? "light-dark(rgb(255 255 255 / 0.65), rgb(255 255 255 / 0.14))"
          : s.contrast === "strong"
            ? "var(--ui-border-400)"
            : "var(--ui-card-border)"
  const transition = (name: string) =>
    name === "none"
      ? "none"
      : name === "slide"
        ? "ui-slide-in"
        : name === "scale"
          ? "ui-scale-in"
          : "ui-fade-in"
  const tokens: Record<string, string> = {
    "--ui-page-enter": transition(m.page),
    "--ui-dropdown-enter": transition(m.dropdown),
    "--ui-dialog-enter": transition(m.dialog),
    "--ui-font-display": safeFont(t.display, display) + ', "Inter Variable", system-ui, sans-serif',
    "--ui-font-body": safeFont(t.body, body) + ', "Inter Variable", system-ui, sans-serif',
    "--ui-heading-scale": t.adaptive ? "clamp(0.82rem, 0.72rem + 0.4vw, 1rem)" : "1rem",
    "--ui-type-scale": String(clamp(t.scale, 0.75, 1.5)),
    "--ui-heading-weight": String(clamp(t.headingWeight, 100, 900)),
    "--ui-body-weight": String(clamp(t.bodyWeight, 100, 900)),
    "--ui-tracking": clamp(t.tracking, -0.08, 0.12) + "em",
    "--ui-leading": String(clamp(t.lineHeight, 1, 2)),
    "--ui-numeric": t.tabular ? "tabular-nums" : "normal",
    "--ui-bg-image": backgrounds[b.style] ?? "none",
    "--ui-bg-size":
      b.style === "noise"
        ? "160px 160px"
        : b.style === "dots" || b.style === "grid"
          ? "22px 22px"
          : "100% 100%",
    "--ui-panel-bg": glass
      ? "color-mix(in srgb, var(--ui-card-bg) " + clamp(s.opacity, 0, 1) * 100 + "%, transparent)"
      : s.style === "tinted"
        ? "var(--ui-primary-50)"
        : s.style === "layered"
          ? "var(--ui-surface-100)"
          : "var(--ui-card-bg)",
    "--ui-panel-filter": glass ? "blur(" + clamp(s.blur, 0, 50) + "px) saturate(185%)" : "none",
    "--ui-panel-border": outlined
      ? clamp(s.borderWidth, 0, 5) +
        "px " +
        (["solid", "dashed", "dotted"].includes(s.borderStyle) ? s.borderStyle : "solid") +
        " " +
        border
      : "0 solid transparent",
    "--ui-panel-shadow":
      s.style === "borderless" || s.style === "outlined"
        ? "none"
        : glass
          ? "inset 0 1px 0 light-dark(rgb(255 255 255 / 0.72), rgb(255 255 255 / 0.14)), var(--ui-card-shadow)"
          : "var(--ui-card-shadow)",
    "--ui-dur": duration + "ms",
    "--ui-dur-fast": Math.round(duration * 0.65) + "ms",
    "--ui-dur-slow": Math.round(duration * 1.5) + "ms",
    "--ui-ease": animation.ease,
    "--ui-hover-lift": m.hover === "lift" ? "-2px" : "0px",
    "--ui-hover-scale": m.hover === "scale" ? "1.04" : "1",
    "--ui-press-scale": m.press === "scale" ? ".96" : "1",
    "--ui-icon-scale": String(clamp(icons.scale, 0.65, 1.6)),
    "--ui-icon-stroke": String(clamp(icons.strokeWidth, 0.5, 4)),
    "--ui-icon-fill":
      icons.style === "duotone" ? "color-mix(in srgb,currentColor 16%,transparent)" : "none"
  }
  for (const [key, value] of Object.entries(shape))
    if (
      value &&
      Object.hasOwn(radius, value) &&
      ["button", "input", "card", "dialog", "avatar", "badge", "dropdown"].includes(key)
    )
      tokens["--ui-" + key + "-radius"] = radius[value]
  const colors: Record<string, string> = {
    ...semanticColors,
    ...theme.colors,
    primary: theme.accent
  }
  const night: Record<string, string> = {
    ...darkDefaults,
    primary: autoDarkTone(theme.accent),
    ...theme.colors,
    ...theme.darkColors
  }
  const pair = (a: string, d: string) => (a === d ? a : "light-dark(" + a + "," + d + ")")
  for (const [index, [key, base]] of Object.entries(colors).entries()) {
    const dark = night[key] ?? base
    const dayScale = colorScale(base, theme.saturation)
    const darkScale = dark === base ? dayScale : colorScale(dark, theme.saturation)
    const prefix =
      Object.hasOwn(semanticColors, key) || key === "primary" ? "--ui-" + key : "--ui-custom-" + key
    tokens[prefix] = pair(base, dark)
    tokens[prefix + "-solid-on"] = pair(foreground(base), foreground(dark))
    tokens[prefix + "-on"] = tokens[prefix + "-solid-on"]
    const darkTint = (pct: number) => `color-mix(in srgb, ${dark} ${pct}%, var(--ui-surface))`
    const darkTintStep: Partial<Record<(typeof colorSteps)[number], string>> = {
      50: darkTint(12),
      100: darkTint(18),
      200: darkTint(28)
    }
    tokens[prefix + "-ink"] = pair(dayScale[7], darkScale[2])
    tokens[prefix + "-light"] = pair(dayScale[0], darkTint(14))
    for (const [i, step] of colorSteps.entries()) {
      tokens[prefix + "-" + step] = pair(dayScale[i], darkTintStep[step] ?? darkScale[10 - i])
      tokens["--ui-palette-" + key + "-" + step] = tokens[prefix + "-" + step]
    }
    if (key === "primary") tokens[prefix + "-500"] = tokens[prefix + "-ink"]
    tokens["--ui-chart-" + (index + 1)] = pair(dayScale[6], darkScale[3])
  }
  return tokens
}
