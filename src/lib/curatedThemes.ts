import type { UiPreset, UiThemeOptions } from "../types"
import { uiPresets } from "./theme"

export interface UiThemeCatalogEntry {
  id: string
  label: string
  theme: UiThemeOptions
  tokens?: Record<string, string>
}

/** For themes whose own text is too light for the usual shades of it */
const readableText = (
  lightStrong: number,
  lightMuted: number,
  darkStrong = 76,
  darkMuted = 60
) => ({
  "--ui-fg-700": `light-dark(color-mix(in srgb, var(--ui-fg) ${lightStrong}%, var(--ui-surface)), color-mix(in srgb, var(--ui-fg) ${darkStrong}%, var(--ui-surface)))`,
  "--ui-fg-500": `light-dark(color-mix(in srgb, var(--ui-fg) ${lightMuted}%, var(--ui-surface)), color-mix(in srgb, var(--ui-fg) ${darkMuted}%, var(--ui-surface)))`
})

export const uiCuratedThemes: readonly UiThemeCatalogEntry[] = [
  {
    id: "supabase",
    label: "Supabase",
    theme: {
      preset: "minimal",
      accent: "#0d7a47",
      neutral: "zinc",
      radius: "sm",
      elevation: "flat",
      shape: { button: "sm", input: "sm", card: "md", dialog: "md" },
      colors: {
        secondary: "#2563eb",
        success: "#15803d",
        warning: "#a16207",
        danger: "#ca3214"
      },
      darkColors: {
        primary: "#3ecf8e",
        secondary: "#93c5fd",
        success: "#4ade80",
        warning: "#fbbf24",
        danger: "#fca5a5"
      },
      typography: { preset: "clean", headingWeight: 600, tracking: -0.01 }
    },
    tokens: {
      "--ui-bg": "light-dark(#f8f9fa, #121212)",
      "--ui-surface": "light-dark(#ffffff, #1c1c1c)",
      "--ui-surface-50": "light-dark(#f3f4f6, #171717)",
      "--ui-surface-100": "light-dark(#ededed, #232323)",
      "--ui-surface-200": "light-dark(#e4e4e7, #2c2c2c)",
      "--ui-border-100": "light-dark(#eaeaea, #262626)",
      "--ui-border-200": "light-dark(#dfdfdf, #2e2e2e)",
      "--ui-fg": "light-dark(#171717, #ededed)"
    }
  },
  {
    id: "claude",
    label: "Claude",
    theme: {
      preset: "minimal",
      accent: "#b8502e",
      neutral: "sand",
      radius: "md",
      elevation: "subtle",
      shape: { button: "md", input: "md", card: "lg", dialog: "lg" },
      colors: {
        secondary: "#6b6257",
        info: "#2563eb",
        danger: "#b91c1c"
      },
      darkColors: {
        primary: "#ec9679",
        secondary: "#c4bdb0",
        info: "#78b4fb",
        danger: "#fca5a5"
      },
      typography: { preset: "editorial", headingWeight: 500, tracking: -0.015 }
    },
    tokens: {
      "--ui-bg": "light-dark(#faf9f5, #1f1e1d)",
      "--ui-surface": "light-dark(#ffffff, #2b2b29)",
      "--ui-surface-50": "light-dark(#f4f3ec, #262624)",
      "--ui-surface-100": "light-dark(#eceae0, #333330)",
      "--ui-surface-200": "light-dark(#e2dfd3, #3d3d39)",
      "--ui-border-100": "light-dark(#e8e6dc, #32322f)",
      "--ui-border-200": "light-dark(#d8d5c9, #3f3f3b)",
      "--ui-fg": "light-dark(#141413, #f0eee6)",
      ...readableText(84, 72, 82, 70)
    }
  },
  {
    id: "vercel",
    label: "Vercel",
    theme: {
      preset: "minimal",
      accent: "#171717",
      neutral: "zinc",
      radius: "md",
      elevation: "flat",
      shape: { button: "md", input: "md", card: "md", dialog: "lg" },
      colors: {
        secondary: "#525252",
        info: "#0068d6",
        danger: "#cb2a2f"
      },
      darkColors: {
        primary: "#ededed",
        secondary: "#b8b8b8",
        info: "#72b8ff",
        danger: "#ff8787"
      },
      typography: { preset: "modern", headingWeight: 600, tracking: -0.03 }
    },
    tokens: {
      "--ui-bg": "light-dark(#fafafa, #000000)",
      "--ui-surface": "light-dark(#ffffff, #0a0a0a)",
      "--ui-surface-50": "light-dark(#f5f5f5, #111111)",
      "--ui-surface-100": "light-dark(#ebebeb, #1a1a1a)",
      "--ui-surface-200": "light-dark(#e0e0e0, #262626)",
      "--ui-border-100": "light-dark(#eaeaea, #1f1f1f)",
      "--ui-border-200": "light-dark(#d4d4d4, #2e2e2e)",
      "--ui-fg": "light-dark(#171717, #ededed)"
    }
  },
  {
    id: "neo-brutalism",
    label: "Neo Brutalism",
    theme: {
      preset: "minimal",
      accent: "#c81e1e",
      neutral: "zinc",
      radius: "none",
      elevation: "raised",
      surface: { style: "contrast", borderWidth: 2 },
      colors: {
        secondary: "#0052cc",
        warning: "#a16207",
        success: "#15803d"
      },
      darkColors: {
        primary: "#fca5a5",
        secondary: "#7cb3ff",
        warning: "#facc15"
      },
      typography: { preset: "minimal" }
    },
    tokens: {
      "--ui-bg": "light-dark(#fffdf5, #111111)",
      "--ui-surface": "light-dark(#ffffff, #1a1a1a)",
      "--ui-surface-50": "light-dark(#f5f3eb, #222222)",
      "--ui-surface-100": "light-dark(#ebe8dc, #2b2b2b)",
      "--ui-border-200": "light-dark(#000000, #f5f5f5)",
      "--ui-fg": "light-dark(#000000, #ffffff)",
      "--ui-shadow-1": "3px 3px 0 0 light-dark(#000000, #f5f5f5)",
      "--ui-shadow-2": "4px 4px 0 0 light-dark(#000000, #f5f5f5)"
    }
  },
  {
    id: "sage-garden",
    label: "Sage Garden",
    theme: {
      preset: "minimal",
      accent: "#4d6b57",
      neutral: "sand",
      radius: "sm",
      elevation: "subtle",
      colors: {
        secondary: "#53644e",
        danger: "#c73e3a"
      },
      darkColors: {
        primary: "#9fc4ab",
        secondary: "#b8cab2"
      },
      typography: { preset: "editorial" }
    },
    tokens: {
      "--ui-bg": "light-dark(#f8f7f4, #121512)",
      "--ui-surface": "light-dark(#ffffff, #191d19)",
      "--ui-surface-50": "light-dark(#f3f2ec, #1f241f)",
      "--ui-surface-100": "light-dark(#e8e6e1, #262c26)",
      "--ui-surface-200": "light-dark(#dcd9d0, #2f362f)",
      "--ui-border-100": "light-dark(#ebe9e3, #242a24)",
      "--ui-border-200": "light-dark(#dcd9d0, #313931)",
      "--ui-fg": "light-dark(#1a1f2e, #edf0ec)"
    }
  },
  {
    id: "retro-arcade",
    label: "Retro Arcade",
    theme: {
      preset: "studio",
      accent: "#b5256b",
      neutral: "sand",
      radius: "sm",
      elevation: "raised",
      colors: {
        secondary: "#0f766e",
        warning: "#a16207",
        danger: "#b91c1c"
      },
      darkColors: {
        primary: "#f48cc0",
        secondary: "#5eead4",
        warning: "#facc15",
        danger: "#fca5a5"
      },
      typography: { preset: "technical" }
    },
    tokens: {
      "--ui-bg": "light-dark(#fdf6e3, #002b36)",
      "--ui-surface": "light-dark(#fffdf5, #073642)",
      "--ui-surface-50": "light-dark(#f5eedb, #093f4d)",
      "--ui-surface-100": "light-dark(#eee8d5, #0e4b5b)",
      "--ui-border-100": "light-dark(#e3dcc7, #135363)",
      "--ui-border-200": "light-dark(#c9c1ab, #1f6374)",
      "--ui-fg": "light-dark(#073642, #eee8d5)",
      ...readableText(88, 76, 86, 74)
    }
  },
  {
    id: "catppuccin",
    label: "Catppuccin",
    theme: {
      preset: "soft",
      accent: "#8839ef",
      neutral: "slate",
      radius: "lg",
      elevation: "subtle",
      colors: {
        secondary: "#1e66f5",
        success: "#15803d",
        warning: "#a16207",
        danger: "#d20f39"
      },
      darkColors: {
        primary: "#cba6f7",
        secondary: "#89b4fa",
        success: "#a6e3a1",
        warning: "#f9e2af",
        danger: "#f38ba8"
      },
      typography: { preset: "friendly" }
    },
    tokens: {
      "--ui-bg": "light-dark(#eff1f5, #181825)",
      "--ui-surface": "light-dark(#ffffff, #1e1e2e)",
      "--ui-surface-50": "light-dark(#e6e9ef, #242537)",
      "--ui-surface-100": "light-dark(#e0e4ec, #313244)",
      "--ui-surface-200": "light-dark(#d8dce6, #393b4d)",
      "--ui-border-100": "light-dark(#dce0e8, #313244)",
      "--ui-border-200": "light-dark(#bcc0cc, #45475a)",
      "--ui-fg": "light-dark(#43465e, #cdd6f4)",
      ...readableText(98, 92, 88, 76)
    }
  },
  {
    id: "twitter",
    label: "Twitter",
    theme: {
      preset: "minimal",
      accent: "#0c7abf",
      neutral: "zinc",
      radius: "lg",
      elevation: "flat",
      shape: { button: "pill", input: "pill", badge: "pill", card: "lg", dialog: "xl" },
      colors: {
        secondary: "#536471",
        danger: "#c81e2b"
      },
      darkColors: {
        primary: "#62b8f6",
        secondary: "#b4bcc6",
        danger: "#fca5a5"
      },
      typography: { preset: "clean", headingWeight: 700, tracking: -0.015 }
    },
    tokens: {
      "--ui-bg": "light-dark(#ffffff, #000000)",
      "--ui-surface": "light-dark(#f7f9f9, #16181c)",
      "--ui-surface-50": "light-dark(#f7f9f9, #121417)",
      "--ui-surface-100": "light-dark(#eff3f4, #202327)",
      "--ui-surface-200": "light-dark(#e1e8ed, #2c3035)",
      "--ui-border-100": "light-dark(#eff3f4, #26292d)",
      "--ui-border-200": "light-dark(#cfd9de, #2f3336)",
      "--ui-fg": "light-dark(#0f1419, #e7e9ea)"
    }
  },
  {
    id: "one-dark",
    label: "One Dark",
    theme: {
      preset: "minimal",
      accent: "#3b6de0",
      neutral: "slate",
      radius: "sm",
      density: "compact",
      elevation: "flat",
      colors: {
        secondary: "#a626a4",
        success: "#387c38",
        warning: "#986801",
        danger: "#c93b30",
        info: "#0369a1"
      },
      darkColors: {
        primary: "#65b2f0",
        secondary: "#d597e8",
        success: "#98c379",
        warning: "#e5c07b",
        danger: "#f2969e",
        info: "#5bbac6"
      },
      typography: { preset: "clean", tabular: true }
    },
    tokens: {
      "--ui-bg": "light-dark(#f0f0f1, #21252b)",
      "--ui-surface": "light-dark(#fafafa, #282c34)",
      "--ui-surface-50": "light-dark(#f4f4f5, #2c313a)",
      "--ui-surface-100": "light-dark(#e5e5e6, #313640)",
      "--ui-surface-200": "light-dark(#dbdbdc, #383e4a)",
      "--ui-border-100": "light-dark(#e5e5e6, #2c313c)",
      "--ui-border-200": "light-dark(#d0d0d4, #3e4451)",
      "--ui-fg": "light-dark(#383a42, #c8ceda)",
      ...readableText(96, 90, 94, 86)
    }
  }
]

const presetEntries: UiThemeCatalogEntry[] = (Object.keys(uiPresets) as UiPreset[]).map((id) => ({
  id,
  label: id.charAt(0).toUpperCase() + id.slice(1),
  theme: {
    preset: id,
    ...uiPresets[id]
  }
}))

export const uiThemeCatalog: readonly UiThemeCatalogEntry[] = [...presetEntries, ...uiCuratedThemes]

const catalogById = new Map<string, UiThemeCatalogEntry>(
  uiThemeCatalog.map((entry) => [entry.id, entry])
)

export const resolveUiThemeChoice = (id: string): UiThemeCatalogEntry | undefined =>
  catalogById.get(id)
