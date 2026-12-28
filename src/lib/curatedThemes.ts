import type { UiPreset, UiThemeOptions } from "../types"
import { uiPresets } from "./theme"

export interface UiThemeCatalogEntry {
  id: string
  label: string
  theme: UiThemeOptions
  tokens?: Record<string, string>
}

/** For themes whose own text is too light for the usual shades of it */
const readableText = (strong: number, muted: number) => ({
  "--ui-fg-700": `color-mix(in srgb, var(--ui-fg) ${strong}%, var(--ui-surface))`,
  "--ui-fg-500": `color-mix(in srgb, var(--ui-fg) ${muted}%, var(--ui-surface))`
})

export const uiCuratedThemes: readonly UiThemeCatalogEntry[] = [
  {
    id: "supabase",
    label: "Supabase",
    theme: {
      preset: "minimal",
      accent: "#0d7a47",
      neutral: "zinc",
      radius: "md",
      elevation: "subtle",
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
        warning: "#fbbf24"
      },
      typography: { preset: "clean" }
    },
    tokens: {
      "--ui-bg": "light-dark(#fcfcfc, #121212)",
      "--ui-surface": "light-dark(#ffffff, #171717)",
      "--ui-surface-50": "light-dark(#f8f8f8, #1c1c1c)",
      "--ui-surface-100": "light-dark(#ededed, #242424)",
      "--ui-surface-200": "light-dark(#e4e4e7, #2e2e2e)",
      "--ui-border-100": "light-dark(#e8e8e8, #242424)",
      "--ui-border-200": "light-dark(#dfdfdf, #2e2e2e)",
      "--ui-fg": "light-dark(#171717, #ededed)"
    }
  },
  {
    id: "claude",
    label: "Claude",
    theme: {
      preset: "minimal",
      accent: "#a84a2b",
      neutral: "sand",
      radius: "md",
      elevation: "subtle",
      colors: {
        secondary: "#6e5540",
        danger: "#b91c1c"
      },
      darkColors: {
        primary: "#e89a7f",
        secondary: "#cbbba7",
        danger: "#fca5a5"
      },
      typography: { preset: "editorial" }
    },
    tokens: {
      "--ui-bg": "light-dark(#faf9f5, #262624)",
      "--ui-surface": "light-dark(#ffffff, #30302e)",
      "--ui-surface-50": "light-dark(#f5f4ee, #2b2b29)",
      "--ui-surface-100": "light-dark(#ede9de, #383834)",
      "--ui-surface-200": "light-dark(#e3dfd3, #42423d)",
      "--ui-border-100": "light-dark(#e8e6de, #383834)",
      "--ui-border-200": "light-dark(#dad9d4, #45453f)",
      "--ui-fg": "light-dark(#3d3929, #ecebe4)",
      ...readableText(88, 78)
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
      colors: {
        secondary: "#525252",
        danger: "#c92a2a"
      },
      darkColors: {
        primary: "#ededed",
        secondary: "#c4c4cc",
        danger: "#ff8787"
      },
      typography: { preset: "modern" }
    },
    tokens: {
      "--ui-bg": "light-dark(#fafafa, #000000)",
      "--ui-surface": "light-dark(#ffffff, #0a0a0a)",
      "--ui-surface-50": "light-dark(#f7f7f7, #111111)",
      "--ui-surface-100": "light-dark(#f0f0f0, #171717)",
      "--ui-surface-200": "light-dark(#e5e5e5, #222222)",
      "--ui-border-100": "light-dark(#eaeaea, #1f1f1f)",
      "--ui-border-200": "light-dark(#d4d4d4, #2e2e2e)",
      "--ui-fg": "light-dark(#000000, #ededed)"
    }
  },
  {
    id: "neo-brutalism",
    label: "Neo Brutalism",
    theme: {
      preset: "bold",
      accent: "#c81e1e",
      neutral: "zinc",
      radius: "none",
      elevation: "raised",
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
      "--ui-fg": "light-dark(#073642, #eee8d5)"
    }
  },
  {
    id: "catppuccin",
    label: "Catppuccin",
    theme: {
      preset: "soft",
      accent: "#7c2ae8",
      neutral: "slate",
      radius: "lg",
      elevation: "subtle",
      colors: {
        secondary: "#1d4ed8",
        success: "#15803d",
        warning: "#a16207",
        danger: "#c81e3a"
      },
      darkColors: {
        primary: "#cba6f7",
        secondary: "#93c5fd",
        success: "#a6e3a1",
        warning: "#f9e2af",
        danger: "#f38ba8"
      },
      typography: { preset: "friendly" }
    },
    tokens: {
      "--ui-bg": "light-dark(#eff1f5, #1e1e2e)",
      "--ui-surface": "light-dark(#ffffff, #181825)",
      "--ui-surface-50": "light-dark(#e6e9ef, #242437)",
      "--ui-surface-100": "light-dark(#dce0e8, #313244)",
      "--ui-border-100": "light-dark(#dce0e8, #313244)",
      "--ui-border-200": "light-dark(#ccd0da, #45475a)",
      "--ui-fg": "light-dark(#4c4f69, #cdd6f4)",
      ...readableText(96, 90)
    }
  },
  {
    id: "twitter",
    label: "Twitter",
    theme: {
      preset: "minimal",
      accent: "#0b6db8",
      neutral: "slate",
      radius: "full",
      elevation: "flat",
      colors: {
        secondary: "#536471",
        danger: "#c81e2b"
      },
      darkColors: {
        primary: "#60b8f7",
        secondary: "#b0bcc8",
        danger: "#fca5a5"
      },
      typography: { preset: "clean" }
    },
    tokens: {
      "--ui-bg": "light-dark(#ffffff, #15202b)",
      "--ui-surface": "light-dark(#ffffff, #192734)",
      "--ui-surface-50": "light-dark(#f7f9f9, #1e2d3d)",
      "--ui-surface-100": "light-dark(#eff3f4, #22303c)",
      "--ui-border-100": "light-dark(#eff3f4, #2f3e4e)",
      "--ui-border-200": "light-dark(#cfd9de, #38444d)",
      "--ui-fg": "light-dark(#0f1419, #f7f9f9)"
    }
  },
  {
    id: "one-dark",
    label: "One Dark",
    theme: {
      preset: "studio",
      accent: "#2563eb",
      neutral: "slate",
      radius: "sm",
      elevation: "flat",
      colors: {
        secondary: "#8b1d89",
        success: "#15803d",
        warning: "#a16207",
        danger: "#c81e1e"
      },
      darkColors: {
        primary: "#7ec0f7",
        secondary: "#d89fe8",
        success: "#98c379",
        warning: "#f5c962",
        danger: "#fca5a5"
      },
      typography: { preset: "clean" }
    },
    tokens: {
      "--ui-bg": "light-dark(#fafafa, #282c34)",
      "--ui-surface": "light-dark(#ffffff, #21252b)",
      "--ui-surface-50": "light-dark(#f0f0f1, #2c313c)",
      "--ui-surface-100": "light-dark(#e5e5e6, #333842)",
      "--ui-surface-200": "light-dark(#d8d8da, #3e4451)",
      "--ui-border-100": "light-dark(#e5e5e6, #333842)",
      "--ui-border-200": "light-dark(#d0d0d4, #3e4451)",
      "--ui-fg": "light-dark(#383a42, #abb2bf)",
      ...readableText(96, 90)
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
