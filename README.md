# Pure UI

Package: `pure-ui` · Repository: [github.com/davidaganov/pure-ui](https://github.com/davidaganov/pure-ui)

Themeable Vue 3 component library built with Reka UI and Tailwind CSS v4. ESM-only and SSR-ready for both Vue 3 (Vite) and Nuxt 3/4 applications.

## Development

Use the Node.js and pnpm versions declared in `package.json` (`corepack enable` picks up the pnpm version automatically).

```sh
pnpm install
pnpm dev
```

The playground runs at `http://localhost:5176` and imports source components directly. Library consumers import the compiled `dist` package.

```sh
pnpm format:check
pnpm lint
pnpm type-check
pnpm test
pnpm build
pnpm build:playground
```

`pnpm build` generates JavaScript, TypeScript declarations, and styles. Always run `pnpm build` before consuming the library locally.

## Application setup

Install the package along with its peer dependencies listed in `package.json`.

### Theme & customization

Import the theme in your application's Tailwind CSS v4 entry:

```css
@import "tailwindcss";
@import "pure-ui/theme.css";
```

All primary palette shades (`--ui-primary-50` through `--ui-primary-900`), borders, focus rings, and dark-mode surfaces are derived automatically from `--ui-primary` via `color-mix()`. Override a single token (and any radii/z-index/font tokens) after the import to re-theme the entire kit:

```css
:root {
  --ui-primary: #2563eb;
  --ui-radius-md: 8px;
}
```

### Dark mode & accent switching (`useTheme`)

Use the built-in `useTheme` composable for Light / Dark / System theme switching, live accent changes, optional `localStorage` persistence, and View Transitions circular reveal animation:

```ts
import { useTheme } from "pure-ui"

const { mode, isDark, accent, setTheme, toggleTheme, setAccent, resetAccent } = useTheme({
  defaultMode: "system",
  defaultAccent: "#2563eb"
})
```

### Toasts

Install one toast instance per Vue application before mounting:

```ts
import { createToast } from "pure-ui"

app.use(createToast())
```

In Nuxt, install it from a plugin so SSR requests never share state:

```ts
// plugins/ui-kit.ts
import { createToast } from "pure-ui"

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createToast())
})
```

### Provider

Wrap your application content with `AppKitProvider` and mount `BaseToastContainer`:

```vue
<script setup lang="ts">
import { AppKitProvider, BaseToastContainer } from "pure-ui"
import { resolveUiKitLocale } from "pure-ui/locales"
import { computed } from "vue"
import { RouterLink } from "vue-router"

const currentLanguage = useCurrentLanguage()
const locale = computed(() => resolveUiKitLocale(currentLanguage.value))
</script>

<template>
  <app-kit-provider
    :locale="locale"
    :link-component="RouterLink"
  >
    <router-view />
    <base-toast-container />
  </app-kit-provider>
</template>
```

- Built-in locales: `da`, `de`, `en`, `es`, `fi`, `fr`, `lv`, `no`, `ru`, `sv`, `tr`. Regional codes such as `fr-FR` resolve to their base locale. `messages` accepts partial overrides.
- In Nuxt, pass `NuxtLink` (from `#components`) as `link-component`.
- `resolve-media-url` adapts stored media URLs before media components load or preview them (sync or async).

## Local integration

Link the built kit in a consumer app with `file:../ui-kit` and deduplicate Vue:

```ts
// vite.config.ts
export default defineConfig({
  resolve: { dedupe: ["vue"] }
})

// nuxt.config.ts
export default defineNuxtConfig({
  vite: { resolve: { dedupe: ["vue"] } }
})
```

## Architecture

- `src/components/ui/` — atomic primitives (`UiButton`, `UiInput`, `UiSelect`, `UiColorPicker`, `UiDataTable`, `UiDateRangePicker`, etc.)
- `src/components/base/` — reusable compositions (`BaseSidebar`, `BaseDrawer`, `BaseFilterBar`, `BaseCommandPalette`, `BaseOptionPickerDialog`, `BasePillSwitcher`, `BaseStatusPage`, `BaseOfflineBanner`, `BaseLoadingScreen`, `BaseUnsavedChangesDialog`, etc.)
- `src/components/skeleton/` — loading skeletons
- `src/components/app/` — `AppKitProvider`
- `src/composables/` — `useTheme`, `useToast`, `useUiKitConfig`, `useMediaUpload`, `useDragDrop`, etc.
- `src/styles/` — `tokens.css` (`--ui-*` variables, light + dark themes) and `theme-base.css` (`@theme inline`)
- `src/locales/` — built-in translations for 11 languages

## License

MIT
