import type { UiDesign, UiPreset, UiTheme, UiThemeOptions } from "../types"
import { fontPresets, motionPresets } from "./design"
import { colorScale, colorSteps, designTokens, resolveDesign, validHex } from "./design"

export const uiPresets: Record<UiPreset, Omit<UiTheme, "preset" | keyof UiDesign>> = {
  minimal: {
    accent: "#4f62d6",
    neutral: "zinc",
    radius: "md",
    density: "normal",
    elevation: "flat"
  },
  soft: {
    accent: "#7251b5",
    neutral: "gray",
    radius: "lg",
    density: "comfortable",
    elevation: "subtle"
  },
  glass: {
    accent: "#6d42d9",
    neutral: "slate",
    radius: "xl",
    density: "normal",
    elevation: "raised"
  },
  studio: {
    accent: "#057561",
    neutral: "slate",
    radius: "lg",
    density: "normal",
    elevation: "subtle"
  },
  terminal: {
    accent: "#17784c",
    neutral: "zinc",
    radius: "none",
    density: "compact",
    elevation: "flat"
  },
  bold: {
    accent: "#c93915",
    neutral: "sand",
    radius: "md",
    density: "normal",
    elevation: "raised"
  },
  native: {
    accent: "#1677c8",
    neutral: "midnight",
    radius: "full",
    density: "normal",
    elevation: "subtle"
  },
  luxury: {
    accent: "#8c5a1a",
    neutral: "stone",
    radius: "sm",
    density: "comfortable",
    elevation: "subtle"
  },
  cockpit: {
    accent: "#0e7490",
    neutral: "slate",
    radius: "sm",
    density: "compact",
    elevation: "flat"
  },
  win95: {
    accent: "#000080",
    neutral: "gray",
    radius: "none",
    density: "compact",
    elevation: "raised"
  },
  web3: {
    accent: "#0e7490",
    neutral: "midnight",
    radius: "full",
    density: "normal",
    elevation: "raised"
  },
  neuroslop: {
    accent: "#7c3aed",
    neutral: "slate",
    radius: "xl",
    density: "comfortable",
    elevation: "raised"
  }
}

const scales = {
  compact: {
    xxs: 20,
    xs: 24,
    sm: 28,
    md: 32,
    lg: 40,
    insetSm: 2,
    insetMd: 2,
    insetLg: 4,
    pxSm: 8,
    pxMd: 10,
    pxLg: 14,
    padding: 12,
    wide: 16,
    row: 8,
    gap: 8
  },
  normal: {
    xxs: 20,
    xs: 28,
    sm: 32,
    md: 40,
    lg: 48,
    insetSm: 2,
    insetMd: 4,
    insetLg: 4,
    pxSm: 12,
    pxMd: 14,
    pxLg: 18,
    padding: 16,
    wide: 24,
    row: 12,
    gap: 12
  },
  comfortable: {
    xxs: 24,
    xs: 32,
    sm: 36,
    md: 48,
    lg: 56,
    insetSm: 4,
    insetMd: 4,
    insetLg: 6,
    pxSm: 14,
    pxMd: 16,
    pxLg: 20,
    padding: 24,
    wide: 32,
    row: 16,
    gap: 16
  }
}
export const hues = {
  gray: "#667085",
  zinc: "#71717a",
  slate: "#48678d",
  stone: "#887665",
  sand: "#b48645",
  midnight: "#1f5396"
}
const radiusScales = {
  none: { xs: 0, sm: 0, md: 0, lg: 0, xl: 0, xxl: 0 },
  sm: { xs: 2, sm: 3, md: 4, lg: 6, xl: 8, xxl: 10 },
  md: { xs: 4, sm: 6, md: 8, lg: 10, xl: 12, xxl: 16 },
  lg: { xs: 4, sm: 8, md: 12, lg: 14, xl: 16, xxl: 20 },
  xl: { xs: 4, sm: 10, md: 14, lg: 18, xl: 22, xxl: 26 },
  full: { xs: 4, sm: 10, md: 14, lg: 18, xl: 24, xxl: 28 }
} as const

const oneOf =
  (...values: string[]) =>
  (value: unknown) =>
    typeof value === "string" && values.includes(value)
const numeric = (value: unknown) => typeof value === "number" && Number.isFinite(value)
const boolean = (value: unknown) => typeof value === "boolean"
const font = (value: unknown) => typeof value === "string" && /^[\w -]{1,60}$/.test(value)
type Validator = (value: unknown) => boolean
const objectValues = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
const fields = (rules: Record<string, Validator>) => (value: unknown) =>
  objectValues(value) &&
  Object.entries(rules).every(([key, check]) => value[key] === undefined || check(value[key]))

const paletteValues = (value: unknown) =>
  objectValues(value) &&
  Object.entries(value).every(([key, hex]) => /^[a-z][a-z0-9-]{0,30}$/.test(key) && validHex(hex))
const shapeValue = oneOf(...Object.keys(radiusScales), "pill", "circle")
const themeFields = fields({
  preset: oneOf(...Object.keys(uiPresets)),
  density: oneOf(...Object.keys(scales)),
  neutral: oneOf(...Object.keys(hues)),
  radius: oneOf(...Object.keys(radiusScales)),
  elevation: oneOf("flat", "subtle", "raised"),
  accent: validHex,
  saturation: numeric,
  colors: paletteValues,
  darkColors: paletteValues,
  typography: fields({
    preset: oneOf(...Object.keys(fontPresets)),
    display: font,
    body: font,
    adaptive: boolean,
    scale: numeric,
    headingWeight: numeric,
    bodyWeight: numeric,
    tracking: numeric,
    lineHeight: numeric,
    tabular: boolean
  }),
  motion: fields({
    preset: oneOf(...Object.keys(motionPresets)),
    speed: numeric,
    hover: oneOf("none", "lift", "scale"),
    press: oneOf("none", "scale"),
    dialog: oneOf("fade", "scale", "slide"),
    dropdown: oneOf("fade", "scale", "slide"),
    page: oneOf("fade", "slide", "none")
  }),
  surface: fields({
    style: oneOf(
      "auto",
      "solid",
      "tinted",
      "glass",
      "outlined",
      "layered",
      "borderless",
      "contrast"
    ),
    contrast: oneOf("subtle", "strong"),
    borderStyle: oneOf("solid", "dashed", "dotted"),
    borderWidth: numeric,
    blur: numeric,
    opacity: numeric
  }),
  background: fields({
    style: oneOf("solid", "gradient", "glow", "dots", "grid", "noise"),
    intensity: numeric
  }),
  icons: fields({ style: oneOf("outline", "duotone"), scale: numeric, strokeWidth: numeric }),
  shape: fields({
    button: shapeValue,
    input: shapeValue,
    card: shapeValue,
    dialog: shapeValue,
    badge: shapeValue,
    avatar: shapeValue,
    dropdown: shapeValue
  })
})

/** Validates plain theme configuration read from JSON or browser storage. */
export const isUiThemeOptions = (value: unknown): value is UiThemeOptions => themeFields(value)

// The name of a preset can come from a saved theme or from plain JavaScript and no longer exist
const isPreset = (value: unknown): value is UiPreset =>
  typeof value === "string" && Object.hasOwn(uiPresets, value)

export const resolveUiTheme = (options: UiThemeOptions = {}): UiTheme => {
  const preset = isPreset(options.preset) ? options.preset : "minimal"
  const base = uiPresets[preset]
  return {
    ...resolveDesign(preset, options),
    preset,
    density: options.density ?? base.density,
    radius: options.radius ?? base.radius,
    neutral: options.neutral ?? base.neutral,
    elevation: options.elevation ?? base.elevation,
    accent: validHex(options.colors?.primary)
      ? options.colors.primary
      : validHex(options.accent)
        ? options.accent
        : base.accent
  }
}

const luminance = (hex: string) => {
  const channel = (start: number) => {
    const c = parseInt(hex.slice(start, start + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}
export const contrastRatio = (a: string, b: string) => {
  const x = luminance(a),
    y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
export const accentForeground = (accent: string) =>
  contrastRatio(accent, "#ffffff") >= 4.5 ? "#ffffff" : "#000000"

const px = (n: number) => n + "px"

export const uiThemeTokens = (options: UiThemeOptions) => {
  const theme = resolveUiTheme(options)
  const { preset, neutral, radius, elevation, density } = theme
  const {
    xxs,
    xs,
    sm,
    md,
    lg,
    insetSm,
    insetMd,
    insetLg,
    pxSm,
    pxMd,
    pxLg,
    padding,
    wide,
    row,
    gap
  } = scales[density]
  const rs = radiusScales[radius]
  const hue = hues[neutral]
  const tone = (light: number, dark: number) =>
    `light-dark(color-mix(in srgb, ${hue} ${light}%, white), color-mix(in srgb, ${hue} ${dark}%, #08090d))`
  const bold = preset === "bold"
  const glass = preset === "glass"
  const slop = preset === "neuroslop"
  const win95 = preset === "win95"
  const web3 = preset === "web3"
  const flat = elevation === "flat"
  const raised = elevation === "raised"
  const shadow = (level: number) => {
    if (flat) return "0 0 0 transparent"
    if (bold) {
      const offset = px(Math.min(level, 4))
      return `${offset} ${offset} 0 light-dark(var(--ui-fg), var(--ui-bg))`
    }
    if (win95) {
      return `inset 2px 2px 0 light-dark(#ffffff, #4e535c), inset -2px -2px 0 light-dark(#808080, #111317), 1px 1px 0 light-dark(#000000, #000000)`
    }
    if (web3) {
      const alpha = (0.1 + level * 0.035).toFixed(2)
      const darkAlpha = (0.22 + level * 0.05).toFixed(2)
      return `0 ${px(level * 2)} ${px(level * 8)} light-dark(rgb(14 116 144 / ${alpha}), rgb(34 211 238 / ${darkAlpha}))`
    }
    if (slop) {
      const alpha = (0.1 + level * 0.04).toFixed(2)
      const darkAlpha = (0.22 + level * 0.06).toFixed(2)
      return `0 ${px(level * 3)} ${px(level * 9)} light-dark(rgb(124 58 237 / ${alpha}), rgb(168 85 247 / ${darkAlpha}))`
    }
    if (glass) {
      const alpha = (0.04 + level * 0.025).toFixed(2)
      return `0 ${px(level * 2)} ${px(level * 8)} light-dark(rgb(30 27 75 / ${alpha}), rgb(0 0 0 / 0.45))`
    }
    const alpha = (0.03 + level * 0.02).toFixed(2)
    return `0 ${px(level * 2)} ${px(level * 6)} light-dark(rgb(20 24 42 / ${alpha}), rgb(0 0 0 / 0.4))`
  }
  return {
    "--ui-bg": win95 ? "light-dark(#b6cfcf, #0e2626)" : tone(glass ? 19 : 8, 9),
    "--ui-surface": win95 ? "light-dark(#dcd9d0, #26292e)" : tone(0, 21),
    "--ui-surface-hover":
      "light-dark(color-mix(in srgb, var(--ui-fg) 5%, transparent), color-mix(in srgb, var(--ui-fg) 7%, transparent))",
    "--ui-surface-50": win95 ? "light-dark(#e5e2da, #2e3238)" : tone(4, 25),
    "--ui-surface-100": win95 ? "light-dark(#ccc8be, #373c43)" : tone(8, 30),
    "--ui-surface-200": win95 ? "light-dark(#bab6ab, #424750)" : tone(14, 38),
    "--ui-border": win95 ? "light-dark(#808080, #555a63)" : tone(23, 46),
    "--ui-border-100": win95 ? "light-dark(#a0a0a0, #3f444d)" : tone(13, 33),
    "--ui-border-200": win95
      ? "light-dark(#808080, #555a63)"
      : tone(bold ? 70 : 25, bold ? 90 : 48),
    "--ui-border-400": tone(50, 75),
    "--ui-fg": `light-dark(color-mix(in srgb, ${hue} 24%, black), color-mix(in srgb, ${hue} 8%, white))`,
    "--ui-fg-900": "var(--ui-fg)",
    // The gray surfaces of `win95` need a stronger text than white ones
    "--ui-fg-700": `color-mix(in srgb, var(--ui-fg) ${win95 ? 90 : 78}%, var(--ui-surface))`,
    "--ui-fg-500": `color-mix(in srgb, var(--ui-fg) ${win95 ? 80 : 68}%, var(--ui-surface))`,
    "--ui-radius-xs": px(rs.xs),
    "--ui-radius-sm": px(rs.sm),
    "--ui-radius-md": px(rs.md),
    "--ui-radius-lg": px(rs.lg),
    "--ui-radius-xl": px(rs.xl),
    "--ui-radius-2xl": px(rs.xxl),
    "--ui-radius-control": radius === "full" ? "9999px" : px(rs.md),
    "--ui-avatar-radius": radius === "none" ? "0px" : "9999px",
    "--ui-badge-radius": radius === "none" ? "0px" : "9999px",
    "--ui-radius-field":
      radius === "full" ? (preset === "native" ? px(rs.lg) : "9999px") : px(rs.md),
    "--ui-input-radius": "var(--ui-radius-field)",
    "--ui-field-bg": win95
      ? "light-dark(#ffffff, #13161a)"
      : preset === "native"
        ? "var(--ui-surface-100)"
        : "var(--ui-surface)",
    "--ui-field-border": win95
      ? "light-dark(#404040, #5a5f69)"
      : preset === "native"
        ? "var(--ui-border-100)"
        : "var(--ui-border-200)",
    ...Object.fromEntries(
      colorScale(hue, theme.saturation).map((hex, i) => [
        "--ui-palette-neutral-" + colorSteps[i],
        hex
      ])
    ),
    ...designTokens(theme, accentForeground),
    "--ui-shadow-1": shadow(raised ? 2 : 1),
    "--ui-shadow-2": shadow(raised ? 4 : 2),
    "--ui-shadow-3": shadow(raised ? 5 : 3),
    "--ui-shadow-4": shadow(raised ? 6 : 4),
    "--ui-control-h-xxs": px(xxs),
    "--ui-control-h-xs": px(xs),
    "--ui-control-h-sm": px(sm),
    "--ui-control-h-md": px(md),
    "--ui-control-h-lg": px(lg),
    "--ui-control-inset-sm": px(insetSm),
    "--ui-control-inset-md": px(insetMd),
    "--ui-control-inset-lg": px(insetLg),
    "--ui-control-px-sm": px(pxSm),
    "--ui-control-px-md": px(pxMd),
    "--ui-control-px-lg": px(pxLg),
    "--ui-button-height-sm": px(sm),
    "--ui-button-height-md": px(md),
    "--ui-button-height-lg": px(lg),
    "--ui-input-height-sm": px(sm),
    "--ui-input-height-md": px(md),
    "--ui-input-height-lg": px(lg),
    "--ui-card-padding": px(padding),
    "--ui-card-padding-wide": px(wide),
    "--ui-cell-padding": px(row),
    "--ui-gap": px(gap),
    "--ui-button-weight":
      bold || slop || web3
        ? "800"
        : preset === "native" || win95
          ? "700"
          : preset === "minimal"
            ? "500"
            : "600"
  }
}

export const uiThemeCss = (options: UiThemeOptions) =>
  ":root {\n" +
  Object.entries(uiThemeTokens(options))
    .map(([key, value]) => "  " + key + ": " + value + ";")
    .join("\n") +
  "\n}\n"
