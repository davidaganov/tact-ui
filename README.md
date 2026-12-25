# Pure UI

Package: `@davidaganov/pure-ui` · Repository: [github.com/davidaganov/pure-ui](https://github.com/davidaganov/pure-ui)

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

Install `@davidaganov/pure-ui` along with its peer dependencies listed in `package.json`. The unscoped `pure-ui` on npm is an unrelated package.

### Theme & customization

Import the theme in your application's Tailwind CSS v4 entry:

```css
@import "tailwindcss";
@import "@davidaganov/pure-ui/theme.css";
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
import { useTheme } from "@davidaganov/pure-ui"

const { mode, isDark, accent, setTheme, toggleTheme, setAccent, resetAccent } = useTheme({
  defaultMode: "system",
  defaultAccent: "#2563eb"
})
```

Call it wherever you need it: all calls share one theme. The first active call sets the options, and later calls may omit them. With SSR the server renders the default theme, and the saved one is applied right after hydration.

### Toasts

Install one toast instance per Vue application before mounting:

```ts
import { createToast } from "@davidaganov/pure-ui"

app.use(createToast())
```

In Nuxt, install it from a plugin so SSR requests never share state:

```ts
// plugins/ui-kit.ts
import { createToast } from "@davidaganov/pure-ui"

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(createToast())
})
```

### Provider

Wrap your application content with `AppKitProvider` and mount `BaseToastContainer`:

```vue
<script setup lang="ts">
import { AppKitProvider, BaseToastContainer } from "@davidaganov/pure-ui"
import { resolveUiKitLocale } from "@davidaganov/pure-ui/locales"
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

### Theme Builder and presets

Run `pnpm dev` and open **Theme Builder** in the Playground. Choose a preset, then fine-tune each axis. The controls update the entire page. Compare light and dark, pin a snapshot, or compare a saved theme. Mobile limits the sample width to 360 px. Named themes are stored in this browser. The contrast readout covers the solid primary button text at rest.

Use the downloaded `ui.config.ts` with `<AppKitProvider v-bind="uiConfig">`, or import the exported CSS after the kit styles for a root theme. Both exports use the same token generator. The CSS uses modern `light-dark()` and `color-mix()` support.

```ts
import { defineUiKitConfig } from "@davidaganov/pure-ui"

export default defineUiKitConfig({
  preset: "sharp",
  accent: "#2563eb",
  neutral: "slate",
  density: "compact",
  radius: "md",
  elevation: "subtle"
})
```

| Option    | Values                                                     |
| --------- | ---------------------------------------------------------- |
| preset    | minimal, soft, sharp, glass, bold, paper, studio, terminal |
| accent    | Six-digit hex color including #                            |
| neutral   | gray, zinc, slate, stone, sand                             |
| density   | compact, normal, comfortable                               |
| radius    | none, sm, md, lg, xl, full                                 |
| elevation | flat, subtle, raised                                       |
| scheme    | light, dark, or omit to follow the page                    |

A nested provider inherits the parent theme until you choose another preset. Explicit options override the preset. Set `density="compact"` around a table to reduce cell padding locally. A provider with theme settings creates a CSS scope and a matching portal target. Providers with only component defaults inherit the existing scope. Explicit card variants override preset panel styling.

For global mode switching with provider-managed colors use `useTheme({ applyAccent: false })`. Bind the accent ref to the provider if you want to control it with `setAccent`. For programmatic use the package exports `uiPresets`, `resolveUiTheme`, `uiThemeTokens` and `uiThemeCss`.

### Playground and project themes

Use Ctrl+K or Cmd+K to open a component by name. Each component has a URL such as `#/component/UiButton`. Change props, compare presets and copy the Vue example. The API tab derives props, events, slots and supported `ui` parts from source. Complex compositions may require parent components, slot content and event handlers in your app.

The four studio pages share the active theme with the builder. Import a saved JSON theme or a generated `ui.config.ts`. The importer reads JSON without executing code. Export the configuration to reuse the theme in another project.

```ts
import { defineUiKitConfig } from "@davidaganov/pure-ui"

export default defineUiKitConfig({
  preset: "paper",
  typography: { preset: "editorial", adaptive: true, tabular: true },
  colors: { orchid: "#9345a2" },
  darkColors: { orchid: "#dc9aed" },
  shape: { button: "pill", input: "sm" },
  background: { style: "dots", intensity: 0.15 },
  surface: { style: "outlined", borderWidth: 2 },
  icons: { style: "duotone", strokeWidth: 1.6 },
  motion: { preset: "smooth", hover: "lift" },
  components: { Select: { size: "lg" }, Textarea: { rows: 3 } }
})
```

Apply `ui-background` to the page wrapper. The Playground loads variable fonts locally. In your app load only the selected families, for example `@fontsource-variable/playfair-display` and `@fontsource-variable/dm-sans` for Editorial. Include `@fontsource-variable/inter` for Cyrillic fallback or set your own `typography.display` and `typography.body` family names.

Use `color="orchid"` on buttons, alerts and badges. The palette editor shows contrast for solid and soft text at rest. Click a swatch for HEX or Shift-click for a CSS reference such as `var(--ui-palette-orchid-600)`. Named colors use lowercase letters, digits and hyphens and start with a letter. The 11-step OKLCH scale follows the active color scheme. Chart colors are available as `--ui-chart-1` and subsequent numbers.

Use `UiTransition` for conditional content, `UiReveal` for first entry into the viewport and `UiAnimatedNumber` for localized numeric transitions. Add `ui-page` to a keyed page element to use the configured entrance animation. Reduced motion preferences take priority.

The theme audit evaluates the emitted solid and soft color pairs. It estimates glass contrast over the theme background. Check text against the actual backdrop when using translucent panels over images or gradients. The browser suite also runs axe text contrast on the dashboard in light and dark mode.

`pnpm check:size` checks both the shipped CSS and the Brotli sizes of three production consumer bundles. The bundles include Vue and the dependencies reached by the public imports for a button, a form and a data view with overlays. Run `pnpm build` first to measure the current sources.

### Component defaults

Create an app-specific `ui.config.ts` and pass it to `<AppKitProvider v-bind="uiConfig">`. The helper type-checks the configuration without changing global state.

```ts
import { defineUiKitConfig } from "@davidaganov/pure-ui"

export default defineUiKitConfig({
  components: {
    Button: { color: "primary", variant: "solid", size: "md" },
    Card: { variant: "outlined", padding: true },
    Input: { variant: "filled", size: "sm" },
    Dialog: { backdrop: "blur", maxWidth: "max-w-lg" },
    Alert: { color: "info", variant: "accent" },
    StatusBadge: { color: "neutral", variant: "dot", size: "sm" }
  }
})
```

Explicit component props take priority over the nearest provider. Nested providers inherit unspecified fields, including locale and link handling. The same defaults apply to teleported dialogs. Use a Tailwind width class available in your application for `maxWidth`.

`color` accepts primary, neutral, success, warning, danger and info on Button, Alert and StatusBadge. Choose the presentation separately.

| Component   | Variants                                |
| ----------- | --------------------------------------- |
| Button      | solid, soft, outline, ghost, link       |
| Alert       | soft, solid, outline, accent            |
| StatusBadge | soft, solid, outline, dot               |
| Card        | flat, outlined, elevated, tinted, glass |
| Input       | outlined, filled, underlined, ghost     |

```vue
<UiButton color="danger" variant="outline">Delete</UiButton>
<UiStatusBadge color="success" variant="dot" label="Active" />
<UiAlert color="warning" variant="soft">Check your changes.</UiAlert>
```

Use `confirmColor` and `confirmVariant` for BaseConfirmDialog, `color` and `variant` for toast actions, and `color` (neutral or danger) for dropdown items.

### Token overrides

Import overrides after the theme. Set aliases on the same element as the theme, normally the document root. Primitive scales feed semantic roles, which feed component tokens. For example, `--ui-radius-xl` feeds `--ui-radius-container` and then `--ui-card-radius`. Adjust `--ui-primary-on` for light accents.

```css
:root {
  --ui-radius-container: 12px;
  --ui-button-radius: 999px;
  --ui-input-height-md: 2.5rem;
  --ui-card-padding-wide: 2rem;
}
```

See [tokens.css](src/styles/tokens.css) for the full list and [the interactive preview](playground/src/sections/AppearanceSection.vue) for local overrides.

### Layouts and blocks

Open **Layouts & blocks** in the Playground. The layout responds to its container width, so a narrow preview and a full page can share the same markup. Use the component directory to jump directly to a block.

```vue
<AppShell variant="workspace">
  <template #header>My studio</template>
  <template #navigation><UiButton href="/reports">Reports</UiButton></template>
  <MetricCard label="Active users" :value="128" detail="Last 7 days" />
  <template #aside><ActivityFeed :items="events" /></template>
</AppShell>
```

| Layout      | Variants                             | Slots                                      |
| ----------- | ------------------------------------ | ------------------------------------------ |
| AppShell    | sidebar, topbar, floating, workspace | header, navigation, default, aside, footer |
| SplitLayout | start, end, centered                 | panel, default                             |

AppShell moves navigation above the content in narrow containers. Workspace adds a side column for the aside when space permits. SplitLayout hides the optional panel in centered mode.

- Use MetricCard and ActivityFeed for dashboard summaries. Each feed item needs a stable id and title.
- Bind DataToolbar with `v-model` for search and put actions in its default slot.
- Compose FormSection and SettingsRow with your own controls. FormSection provides header and footer slots.
- AuthForm emits `submit` with email and password. Provide labels, loading and error state from the application. The Playground example does not authenticate or store credentials.
- Use HeroSection with its media slot and PricingCard for a landing page.

### Styling component parts

```vue
<UiCard
  :padding="false"
  :ui="{ header: 'px-6 pt-5 font-semibold', body: 'p-6', footer: 'bg-surface-50 p-4' }"
>
  <template #header>Profile</template>
  <UiInput label="Name" :ui="{ label: 'font-semibold', field: 'rounded-full' }" />
  <template #footer><UiButton>Save</UiButton></template>
</UiCard>
```

Set `components.Card.ui` in `defineUiKitConfig` to share classes. Nested providers inherit unspecified parts. A local `ui` prop takes priority over provider classes. Use static Tailwind classes in files scanned by your app. Card uses its default slot directly until you supply a header, a footer or body classes.

Use `UiParts<"Select">` for typed overrides. See [UiPartNames](src/types/appearance.type.ts) for every supported part. In addition to all layouts and blocks, overrides are available on Button, Card, Input, Select, Alert, StatusBadge, Dialog, Dropdown and DataTable.

## Local integration

Link the built kit in a consumer app with `file:../pure-ui` and deduplicate Vue:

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
