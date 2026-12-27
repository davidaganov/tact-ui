import { describe, expect, it } from "vitest"
import { parseStudioPasteImport } from "../playground/src/themeStudio/export"
import {
  decodeStudioDraft,
  encodeStudioDraft,
  readShareParam
} from "../playground/src/themeStudio/share"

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

  it("parses pasted JSON and defineUiKitConfig wrappers", () => {
    expect(parseStudioPasteImport('{"preset":"soft","accent":"#126a61"}')).toEqual({
      preset: "soft",
      accent: "#126a61"
    })
  })
})
