export type ThemeMode = "light" | "dark" | "system"

export interface UseThemeOptions {
  defaultMode?: ThemeMode
  defaultAccent?: string
  applyAccent?: boolean
  storageKey?: string | false
  animate?: boolean
  transitionDuration?: number
}

export type UiPreset =
  | "minimal"
  | "soft"
  | "glass"
  | "bold"
  | "studio"
  | "terminal"
  | "native"
  | "luxury"
  | "cockpit"
  | "win95"
  | "web3"
  | "neuroslop"
export type UiDensity = "compact" | "normal" | "comfortable"
export type UiRadius = "none" | "sm" | "md" | "lg" | "xl" | "full"
export type UiNeutral = "gray" | "zinc" | "slate" | "stone" | "sand" | "midnight"
export type UiElevation = "flat" | "subtle" | "raised"

export type UiTypography =
  | "system"
  | "modern"
  | "clean"
  | "geometric"
  | "friendly"
  | "editorial"
  | "technical"
  | "minimal"
  | "expressive"
export type UiMotion = "instant" | "snappy" | "smooth" | "spring" | "expressive"
export type UiBackground = "solid" | "gradient" | "glow" | "dots" | "grid" | "noise"
export type UiSurface =
  "auto" | "solid" | "tinted" | "glass" | "outlined" | "layered" | "borderless" | "contrast"
export type UiShape = Partial<
  Record<
    "button" | "input" | "card" | "dialog" | "badge" | "avatar" | "dropdown",
    UiRadius | "pill" | "circle"
  >
>
export interface UiDesign {
  typography: {
    preset: UiTypography
    display?: string
    body?: string
    adaptive: boolean
    scale: number
    headingWeight: number
    bodyWeight: number
    tracking: number
    lineHeight: number
    tabular: boolean
  }
  motion: {
    preset: UiMotion
    speed: number
    hover: "none" | "lift" | "scale"
    press: "none" | "scale"
    dialog: "fade" | "scale" | "slide"
    dropdown: "fade" | "scale" | "slide"
    page: "fade" | "slide" | "none"
  }
  surface: {
    style: UiSurface
    contrast: "subtle" | "strong"
    borderWidth: number
    borderStyle: "solid" | "dashed" | "dotted"
    blur: number
    opacity: number
  }
  background: { style: UiBackground; intensity: number }
  shape: UiShape
  icons: { strokeWidth: number; scale: number; style: "outline" | "duotone" }
  colors: Record<string, string>
  darkColors: Record<string, string>
  saturation: number
}
interface UiBaseTheme {
  preset: UiPreset
  density: UiDensity
  radius: UiRadius
  neutral: UiNeutral
  elevation: UiElevation
  accent: string
}
export interface UiThemeOptions extends Partial<UiBaseTheme> {
  typography?: Partial<UiDesign["typography"]>
  motion?: Partial<UiDesign["motion"]>
  surface?: Partial<UiDesign["surface"]>
  background?: Partial<UiDesign["background"]>
  shape?: UiShape
  icons?: Partial<UiDesign["icons"]>
  colors?: Record<string, string>
  darkColors?: Record<string, string>
  saturation?: number
}
export type UiTheme = UiBaseTheme & UiDesign
