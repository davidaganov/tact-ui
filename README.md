<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/davidaganov/tact-ui/main/assets/logo-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/davidaganov/tact-ui/main/assets/logo-light.svg" />
  <img src="https://raw.githubusercontent.com/davidaganov/tact-ui/main/assets/logo-light.svg" alt="TactUI" width="88" />
</picture>

# TactUI

[![npm version](https://img.shields.io/npm/v/tact-ui?color=blue)](https://www.npmjs.com/package/tact-ui)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/davidaganov/tact-ui/blob/main/LICENSE)
[![Vue 3 & Nuxt](https://img.shields.io/badge/Vue%203%20%26%20Nuxt-3%2F4-brightgreen)](https://vuejs.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind%20CSS-v4-38bdf8)](https://tailwindcss.com/)
[![CI](https://github.com/davidaganov/tact-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/davidaganov/tact-ui/actions/workflows/ci.yml)

[Live Playground](https://tact.aganov.dev) · [Figma Plugin](https://www.figma.com/community/plugin/1719113350022940889) · [Design System](https://github.com/davidaganov/tact-ui/blob/main/DESIGN_SYSTEM.md) · [AI Reference (`llms.txt`)](https://github.com/davidaganov/tact-ui/blob/main/llms.txt) · [Contributing](https://github.com/davidaganov/tact-ui/blob/main/CONTRIBUTING.md)

</div>

Ready-to-ship Vue 3 & Nuxt component library built on **Reka UI** and **Tailwind CSS v4** — stop spending engineering time and AI tokens styling headless primitives or aligning radii, heights, and spacing by hand. Focus on product features instead.

![TactUI Theme Studio](https://raw.githubusercontent.com/davidaganov/tact-ui/main/assets/theme-studio.png)

## Features

- **187 ready-to-use components** — drop-in primitives (`TactButton`, `TactInput`, `TactSelect`, `TactDatePicker`, `TactColorPicker`, `TactNumberField`, …), overlays (`TactModal`, `TactDrawer`, `TactActionSheet`, `TactCommandPalette`, …), layouts & blocks (`TactAppShell`, `TactMetricCard`, `TactAuthForm`, `TactPricingCard`, `TactChatComposer`, …), plus 9 tree-shakeable optional addons — no styling boilerplate on top of Reka UI.
- **Aligned out of the box** — unified 4 px control heights, concentric radii, dark mode, and WCAG 2.2 + APCA contrast are verified by automated tests so sibling controls always line up without manual pixel-tweaking.
- **Built to save AI tokens & dev time** — ships `llms.txt`, `llms-full.txt`, `tokens.json`, `DESIGN_SYSTEM.md`, and a portable Agent Skill (`skills/tact-ui/SKILL.md`) so coding agents compose ready components instead of burning tokens on custom CSS.
- **Theme Studio & 12 presets** — 12 presets (`minimal`, `soft`, `glass`, `bold`, `studio`, `terminal`, `native`, `neuroslop`, `win95`, `luxury`, `web3`, `cockpit`), 6 neutral palettes (`gray`, `zinc`, `slate`, `stone`, `sand`, `midnight`), 3 densities, 6 radius scales, 3 elevations, and custom named colors.
- **Native Figma export** — export your exact theme and component subset (including addons) from Theme Studio into Figma via the [**TactUI Kit**](https://www.figma.com/community/plugin/1719113350022940889) plugin with Light/Dark Variables, styles, and in-place token sync.
- **SSR & i18n ready** — ESM-only, `"sideEffects": ["**/*.css"]`, Vue 3 (Vite) & Nuxt 3/4 compatible, 11 built-in locales (`da`, `de`, `en`, `es`, `fi`, `fr`, `lv`, `no`, `ru`, `sv`, `tr`).

![TactUI Components Gallery](https://raw.githubusercontent.com/davidaganov/tact-ui/main/assets/components.png)

## Installation

Install `tact-ui` with its peer dependencies (`vue`, `tailwindcss`, `reka-ui`, `@lucide/vue`, `@vueuse/core`, `@internationalized/date`):

```sh
pnpm add tact-ui
```

Import the theme once in your Tailwind CSS v4 entry (after `@import "tailwindcss";`):

```css
@import "tailwindcss";
@import "tact-ui/theme.css";
```

## Quick Start

### Nuxt 3 / 4

Add the built-in module in `nuxt.config.ts` to auto-import all components, composables, and the SSR-safe toast plugin:

```ts
export default defineNuxtConfig({
  modules: ["tact-ui/nuxt"],
  // Optional, these are the defaults
  tactUi: { components: true, composables: true, toast: true, prefix: "Tact" }
})
```

A component of your app wins over a Tact UI component with the same name. Every component has a file of its own, so `<LazyTactDatePicker>` loads nothing but the date picker.

With `prefix: ""` the components are called `Button`, `Input` and so on, like the exports of `tact-ui/unprefixed`. Only `TactTransition` becomes `MotionTransition`: `<Transition>` is a component of Vue.

### Vue 3 (Vite)

Register toasts once per Vue app:

```ts
import { createToast } from "tact-ui"

app.use(createToast())
```

Wrap your app root with `TactProvider` and mount `TactToastContainer`:

```vue
<script setup lang="ts">
import { defineUiKitConfig, TactProvider, TactToastContainer } from "tact-ui"
import { resolveUiKitLocale } from "tact-ui/locales"
import { RouterLink } from "vue-router"

// or NuxtLink from "#components"

const uiConfig = defineUiKitConfig({
  preset: "soft",
  accent: "#2563eb",
  neutral: "slate",
  density: "normal",
  radius: "md",
  elevation: "subtle"
})
</script>

<template>
  <TactProvider
    v-bind="uiConfig"
    :locale="resolveUiKitLocale('en')"
    :link-component="RouterLink"
  >
    <RouterView />
    <TactToastContainer />
  </TactProvider>
</template>
```

### Light / Dark Mode (`useTheme`)

All calls share one page-level state and hydrate safely without SSR mismatches:

```ts
import { useTheme } from "tact-ui"

const { mode, isDark, toggleTheme, accent, setAccent } = useTheme({
  defaultMode: "system",
  defaultAccent: "#2563eb"
})
```

`setAccent` changes the accent of the page. A `TactProvider` with a theme sets the colors of everything inside of it, so pass the accent on to it:

```vue
<TactProvider v-bind="uiConfig" :accent="accent">
```

### Customizing Styles

- **Theme axes & defaults:** pass `defineUiKitConfig({ preset, accent, typography, motion, components })` to `TactProvider` (nested providers inherit and override locally).
- **Existing Tailwind theme:** import `tact-ui/integration.css` instead of `tact-ui/theme.css` when the app already owns its typography, radius and color scales. It includes TactUI's component styles, tokens and animations, with utility aliases for TactUI-specific names. The `primary`, `secondary`, `background` and `border` colors and the `display` and `body` fonts are taken from your theme if it has them. If it has its own `primary`, pass the same color to `TactProvider` as `accent`: the color of the text on it depends on the accent.
- **CSS tokens:** override `--ui-*` variables after `@import "tact-ui/theme.css";` — see [tokens.css](https://github.com/davidaganov/tact-ui/blob/main/src/styles/tokens.css).
- **Per-part classes:** pass `:ui="{ root: '...', label: '...' }"` on supported components (`UiParts<"Button">`).

## Optional Addons & Tree-Shaking

TactUI is ESM-only with `"sideEffects": ["**/*.css"]` and emits every component as its own module. Importing from `"tact-ui"` never pulls in optional addon code or their third-party libraries — heavy integrations live in dedicated subpath exports with optional peer dependencies:

| Subpath             | Components                                                                                                                                                                                                                                                                | Optional peer dependencies             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `tact-ui/charts`    | `TactAreaChart`, `TactBarChart`, `TactLineChart`, `TactDonutChart`, `TactSparkline`, `TactHeatmapChart`, `TactGaugeChart`, `TactRadarChart`, `TactFunnelChart`                                                                                                            | `echarts`                              |
| `tact-ui/code`      | `TactCodeBlock`, `TactCodeDiff`, `TactTerminalBlock`                                                                                                                                                                                                                      | `shiki`                                |
| `tact-ui/editor`    | `TactRichEditor`                                                                                                                                                                                                                                                          | `@tiptap/vue-3`, `@tiptap/starter-kit` |
| `tact-ui/table`     | `TactDataGrid`                                                                                                                                                                                                                                                            | `@tanstack/vue-table`                  |
| `tact-ui/forms`     | `TactSchemaForm`, `TactFormWizard`, `TactFieldArray`, `TactAutoForm`                                                                                                                                                                                                      | `vee-validate`, `zod`                  |
| `tact-ui/kanban`    | `TactKanbanBoard`                                                                                                                                                                                                                                                         | —                                      |
| `tact-ui/maps`      | `TactMap`                                                                                                                                                                                                                                                                 | `maplibre-gl`                          |
| `tact-ui/motion`    | `TactMotionTabs`, `TactMotionCard`, `TactMotionExpandCard`, `TactMotionReorder`, `TactMotionCounter`, `TactMotionMarquee`, `TactMotionTextReveal`, `TactMotionScrollProgress`, `TactMotionDrawerStack`, `TactMotionPresence`, `TactStaggerList`, `TactMotionScrollReveal` | `motion-v`                             |
| `tact-ui/dates-adv` | `TactScheduler`                                                                                                                                                                                                                                                           | —                                      |

Install only the peer dependencies for the subpaths you actually use, then import directly from the subpath:

```ts
import { TactAreaChart } from "tact-ui/charts"
import { TactKanbanBoard } from "tact-ui/kanban"
```

`TactDataGrid` keeps its selection with the row objects. Pass `row-key="id"` if the app loads the same records again as new objects.

MapLibre 6 cannot find its worker in a bundle, so `TactMap` needs the address. With Vite and Nuxt:

```vue
<script setup lang="ts">
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url"
import { TactMap } from "tact-ui/maps"
</script>

<template>
  <TactMap :worker-url="workerUrl" />
</template>
```

A Vite app with its own server rendering also needs `ssr: { noExternal: ["tact-ui"] }`, because Node cannot import the styles of MapLibre. The Nuxt module takes care of that itself.

Because each subpath and component is isolated, bundlers (Vite, Rollup, Rolldown, Webpack) tree-shake unused components cleanly and keep the core `tact-ui` bundle within its strict size budget (`pnpm check:size`). For Vite auto-imports without Nuxt, `tact-ui/resolver` provides a resolver for `unplugin-vue-components`.

## Figma Export

![TactUI Kit for Figma](https://raw.githubusercontent.com/davidaganov/tact-ui/main/figma/assets/cover.png)

Theme Studio includes a dedicated **Figma** workspace to generate a native Figma UI kit directly from your active theme configuration:

1. Open [Theme Studio](https://tact.aganov.dev/#/themes), tune your preset, accent, neutral palette, radius, density, elevation, and typography, then switch to the **Figma** tab.
2. Pick a component preset (`All`, `Core only`, `Addons`, `Essentials`, `Inputs`, `Navigation`, `Overlays`) or select individual core and addon components. Open any component's inspector to filter specific variant axes (sizes, states, variants) or copy a single component.
3. Choose the color mode (`Light`, `Dark`, or `Both`) and file options (foundations, descriptions, instances, pages by category), then **Copy** or **Download** the JSON configuration.
4. Run the [**TactUI Kit**](https://www.figma.com/community/plugin/1719113350022940889) plugin in Figma, paste or drop the JSON, and click **Generate kit**. The plugin creates a Figma Variable collection (`Light` and `Dark` modes for all color and number tokens), text and effect styles, Lucide vector icons, and native Figma Component Sets.
5. **Update tokens in place:** after tweaking a theme in Theme Studio, select an existing generated TactUI section in Figma, switch the plugin to **Update tokens**, and apply the new JSON to update all bound color and number variables across your file without recreating components.

## Using with AI Agents

- **As an installed dependency:** point your agent at `node_modules/tact-ui/llms.txt` and `llms-full.txt` for exact props, events, slots, and `ui` parts.
- **As a stack-agnostic design reference:** read [DESIGN_SYSTEM.md](https://github.com/davidaganov/tact-ui/blob/main/DESIGN_SYSTEM.md) and [tokens.json](https://github.com/davidaganov/tact-ui/blob/main/tokens.json), or load [skills/tact-ui/SKILL.md](https://github.com/davidaganov/tact-ui/blob/main/skills/tact-ui/SKILL.md).

## Development

```sh
pnpm install        # installs deps and activates .githooks automatically
pnpm dev            # playground at http://localhost:5176
pnpm test           # unit, design-system, and a11y tests
pnpm test:geometry  # Playwright browser tests
pnpm build          # library + styles + types + AI docs
pnpm check:pkg      # publint package export check, component files for Nuxt
pnpm check:size     # Brotli bundle size budgets
pnpm check:ci       # full local mirror of GitHub Actions CI (also run on pre-push)
```

See [CONTRIBUTING.md](https://github.com/davidaganov/tact-ui/blob/main/CONTRIBUTING.md) for branching, hooks, and PR requirements.

## License

[MIT](https://github.com/davidaganov/tact-ui/blob/main/LICENSE)
