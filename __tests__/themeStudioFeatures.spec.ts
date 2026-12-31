import { describe, expect, it } from "vitest"
import { parseStudioPasteImport } from "../playground/src/themeStudio/export"
import {
  clearShareParam,
  decodeStudioDraft,
  encodeStudioDraft,
  readShareParam
} from "../playground/src/themeStudio/share"
import { parseSiteTheme } from "../playground/src/themeStudio/siteTheme"
import { resolveUiTheme } from "../src"

describe("ThemeStudio share URL and CSS paste import", () => {
  it("roundtrips a studio draft through URL-safe base64", () => {
    const draft = {
      version: 2 as const,
      basePreset: "soft" as const,
      overrides: {
        accent: "#4f46e5",
        radius: "lg" as const
      }
    }
    const encoded = encodeStudioDraft(draft)
    expect(encoded).not.toMatch(/[+/=]/)
    expect(decodeStudioDraft(encoded)).toEqual(draft)
    expect(readShareParam(`#/themes?t=${encoded}`)).toBe(encoded)
    expect(readShareParam("#/themes")).toBeNull()
  })

  it("parses pasted CSS variables including oklch, shadcn HSL triplets, and --ui-* tokens", () => {
    const css = `
      :root {
        --primary: oklch(0.55 0.2 260);
        --destructive: 0 84% 60%;
        --ui-card-radius: 14px;
      }
    `
    const parsed = parseStudioPasteImport(css) as {
      accent?: string
      colors?: Record<string, string>
      tokens?: Record<string, string>
    }
    expect(parsed.accent).toMatch(/^#[0-9a-f]{6}$/i)
    expect(parsed.colors?.danger).toMatch(/^#[0-9a-f]{6}$/i)
    expect(parsed.tokens?.["--ui-card-radius"]).toBe("14px")
  })

  it("takes the shared theme out of the address", () => {
    window.location.hash = "#/themes?t=abc"
    expect(readShareParam()).toBe("abc")
    clearShareParam()
    expect(window.location.hash).toBe("#/themes")
    window.location.hash = ""
  })

  it("keeps the light and the dark colors of a pasted theme apart", () => {
    const css = `
      /* .dark { --primary: #000000; } */
      :root { --primary: 221 83% 53%; --secondary: #0f766e; --ui-bg: #ffffff; --ui-gap: 8px }
      .dark { --primary: #93c5fd; --destructive: #fca5a5; --ui-bg: #0a0a0a; --ui-gap: 12px }
    `
    expect(parseStudioPasteImport(css)).toEqual({
      accent: "#2463eb",
      colors: { secondary: "#0f766e" },
      darkColors: { primary: "#93c5fd", danger: "#fca5a5" },
      tokens: { "--ui-bg": "light-dark(#ffffff, #0a0a0a)", "--ui-gap": "8px" }
    })

    const media = "@media (prefers-color-scheme: dark) { :root { --primary: #93c5fd; } }"
    expect(parseStudioPasteImport(media)).toEqual({ darkColors: { primary: "#93c5fd" } })
    expect(parseStudioPasteImport("--primary: #123456")).toEqual({ accent: "#123456" })
    expect(() => parseStudioPasteImport(":root { color: red; }")).toThrow()
  })

  it("keeps the tokens of a theme for the site", () => {
    const theme = resolveUiTheme({ preset: "studio" })
    const saved = { ...theme, tokens: { "--ui-bg": "#fffdf5", "--ui-x": "url(//a.b)" } }
    expect(parseSiteTheme(JSON.parse(JSON.stringify(saved)))).toEqual({
      ...theme,
      tokens: { "--ui-bg": "#fffdf5" }
    })
    expect(parseSiteTheme(theme)).toEqual(theme)
    for (const wrong of [null, "x", { preset: "gone" }]) {
      expect(parseSiteTheme(wrong)).toBeUndefined()
    }
  })

  it("parses pasted JSON and defineUiKitConfig wrappers", () => {
    expect(parseStudioPasteImport('{"preset":"soft","accent":"#126a61"}')).toEqual({
      preset: "soft",
      accent: "#126a61"
    })
  })
})
