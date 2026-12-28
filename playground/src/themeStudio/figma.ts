import type { Color, Kit } from "../../../figma/schema"
import { uiThemeTokens } from "../../../src/lib/theme"
import type { UiTheme } from "../../../src/types/theme.interface"
import { safeCssDeclaration } from "./export"

// Resolve aliases, light-dark(), OKLCH and color-mix in the same engine as the preview.
export function figmaKit(theme: UiTheme, overrides: Record<string, string> = {}): Kit {
  const kit: Kit = {
    version: 1,
    preset: theme.preset,
    colors: {},
    numbers: {},
    fonts: { body: "", display: "" },
    shadows: {}
  }
  const scope = document.createElement("div")
  scope.setAttribute("data-ui-scope", "")
  const probe = document.createElement("div")
  scope.append(probe)
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d")!
  function rgba(css: string) {
    ctx.clearRect(0, 0, 1, 1)
    ctx.fillStyle = css
    ctx.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
    return { r: r / 255, g: g / 255, b: b / 255, a: a / 255 }
  }
  const tokens = {
    ...uiThemeTokens(theme),
    ...Object.fromEntries(Object.entries(overrides).filter(safeCssDeclaration))
  }
  for (const [key, value] of Object.entries(tokens)) scope.style.setProperty(key, value)
  document.body.append(scope)
  try {
    for (const mode of ["light", "dark"]) {
      scope.dataset.theme = mode
      scope.style.colorScheme = mode
      const style = getComputedStyle(scope)
      const keys = new Set([
        ...Object.keys(tokens),
        ...Array.from(style).filter((k) => k.startsWith("--ui-"))
      ])
      for (const key of keys) {
        const name = key.slice(5)
        const value = style.getPropertyValue(key).trim()
        if (!value) continue
        if (CSS.supports("color", value)) {
          probe.style.backgroundColor = value
          const color = rgba(getComputedStyle(probe).backgroundColor)
          if (mode === "light") kit.colors[name] = [color, color]
          else if (kit.colors[name]) kit.colors[name][1] = color
        } else if (mode === "light") {
          if (/^-?[\d.]+(px|rem)?$/.test(value) && Number.isFinite(parseFloat(value)))
            kit.numbers[name] =
              parseFloat(value) *
              (value.endsWith("rem")
                ? parseFloat(getComputedStyle(document.documentElement).fontSize)
                : 1)
          // Figma has no percentages, a round button is one with the largest radius
          else if (name.endsWith("radius") && value.endsWith("%")) kit.numbers[name] = 9999
          if (name === "font-body" || name === "font-display")
            kit.fonts[name === "font-body" ? "body" : "display"] = value
              .split(",")[0]
              .replace(/["']/g, "")
              .replace(/ Variable$/, "")
              .trim()
        }
        if (name.endsWith("shadow") || name.startsWith("shadow-")) {
          probe.style.boxShadow = "var(" + key + ")"
          const shadow = getComputedStyle(probe).boxShadow.match(
            /^(.+?\)) (-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (-?[\d.]+)px$/
          )
          if (shadow) {
            const color = rgba(shadow[1])
            const token = "effect-" + name
            if (mode === "dark") {
              if (kit.colors[token]) kit.colors[token][1] = color
              continue
            }
            kit.colors[token] = [color, color]
            kit.shadows[name] = {
              color,
              x: +shadow[2],
              y: +shadow[3],
              blur: +shadow[4],
              spread: +shadow[5]
            }
          }
        }
      }
    }
    kit.colors["primary-hover"] = kit.colors.primary.map(({ r, g, b, a }) => ({
      r: r * 0.9,
      g: g * 0.9,
      b: b * 0.9,
      a
    })) as [Color, Color]
    kit.colors["primary-hover-soft"] = kit.colors.primary.map((c) => ({ ...c, a: 0.2 })) as [
      Color,
      Color
    ]
    return kit
  } finally {
    scope.remove()
  }
}
