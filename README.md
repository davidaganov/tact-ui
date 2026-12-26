# TactUI

Themeable Vue 3 & Nuxt component library built on **Reka UI** and **Tailwind CSS v4** with an OKLCH theme engine, WCAG 2.2 + APCA contrast contracts, and concentric radii.

[Live Playground](https://tact.aganov.dev) · [Design System](./DESIGN_SYSTEM.md) · [AI Reference (`llms.txt`)](./llms.txt) · [Contributing](./CONTRIBUTING.md)

## Features

- **120 components** — primitives (`TactButton`, `TactInput`, `TactSelect`, …), compositions (`TactModal`, `TactDrawer`, `TactActionSheet`, `TactListGroup`, …), layouts (`TactAppShell`), blocks (`TactMetricCard`, `TactDataToolbar`, `TactFormSection`, `TactAuthForm`, `TactPricingCard`, `TactChatComposer`, …), and skeletons.
- **OKLCH theme engine** — 8 presets (`minimal`, `soft`, `glass`, `bold`, `paper`, `studio`, `terminal`, `native`), 6 neutral palettes (`gray`, `zinc`, `slate`, `stone`, `sand`, `midnight`), 3 densities, 6 radius scales, 3 elevations, and custom named colors.
- **Verified design contracts** — automated WCAG 2.2 AA + APCA contrast, 4 px control grid, concentric radii, axe-core accessibility, and Playwright browser geometry tests.
- **SSR & i18n ready** — ESM-only, Vue 3 (Vite) & Nuxt 3/4 compatible, 11 built-in locales (`da`, `de`, `en`, `es`, `fi`, `fr`, `lv`, `no`, `ru`, `sv`, `tr`).
- **AI-native docs** — ships `llms.txt`, `llms-full.txt`, `tokens.json`, `DESIGN_SYSTEM.md`, and a portable Agent Skill (`skills/tact-ui/SKILL.md`).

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

const { mode, isDark, toggleTheme, setAccent } = useTheme({
  defaultMode: "system",
  defaultAccent: "#2563eb"
})
```

### Customizing Styles

- **Theme axes & defaults:** pass `defineUiKitConfig({ preset, accent, typography, motion, components })` to `TactProvider` (nested providers inherit and override locally).
- **Existing Tailwind theme:** import `tact-ui/integration.css` instead of `tact-ui/theme.css` when the app already owns its typography, radius and color scales. It includes TactUI's component styles, tokens and animations, with utility aliases for TactUI-specific names. The `primary`, `secondary`, `background` and `border` colors and the `display` and `body` fonts are taken from your theme if it has them. If it has its own `primary`, pass the same color to `TactProvider` as `accent`: the color of the text on it depends on the accent.
- **CSS tokens:** override `--ui-*` variables after `@import "tact-ui/theme.css";` — see [tokens.css](./src/styles/tokens.css).
- **Per-part classes:** pass `:ui="{ root: '...', label: '...' }"` on supported components (`UiParts<"Button">`).

## Using with AI Agents

- **As an installed dependency:** point your agent at `node_modules/tact-ui/llms.txt` and `llms-full.txt` for exact props, events, slots, and `ui` parts.
- **As a stack-agnostic design reference:** read [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md) and [tokens.json](./tokens.json), or load [skills/tact-ui/SKILL.md](./skills/tact-ui/SKILL.md).

## Development

```sh
pnpm install        # installs deps and activates .githooks automatically
pnpm dev            # playground at http://localhost:5176
pnpm test           # unit, design-system, and a11y tests
pnpm test:geometry  # Playwright browser tests
pnpm build          # library + styles + types + AI docs
pnpm check:pkg      # publint package export check, component files for Nuxt
pnpm check:size     # Brotli bundle size budgets
```

See [CONTRIBUTING.md](./CONTRIBUTING.md) for branching, hooks, and PR requirements.

## License

[MIT](./LICENSE)
