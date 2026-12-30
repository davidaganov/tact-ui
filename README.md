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

- **189 ready-to-use components** — drop-in primitives (`TactButton`, `TactInput`, `TactSelect`, `TactDatePicker`, `TactColorPicker`, `TactNumberField`, …), overlays (`TactModal`, `TactDrawer`, `TactActionSheet`, `TactCommandPalette`, …), layouts & blocks (`TactAppShell`, `TactMetricCard`, `TactAuthForm`, `TactPricingCard`, `TactChatComposer`, …), plus 10 tree-shakeable optional addons — no styling boilerplate on top of Reka UI.
- **Aligned out of the box** — unified 4 px control heights, concentric radii, dark mode, and WCAG 2.2 + APCA contrast are verified by automated tests so sibling controls always line up without manual pixel-tweaking.
- **Built to save AI tokens & dev time** — ships `llms.txt`, `llms-full.txt`, `tokens.json`, `DESIGN_SYSTEM.md`, and a portable Agent Skill (`skills/tact-ui/SKILL.md`) so coding agents compose ready components instead of burning tokens on custom CSS.
- **Theme Studio & 11 presets** — 11 presets (`minimal`, `soft`, `glass`, `bold`, `studio`, `terminal`, `native`, `neuroslop`, `win95`, `luxury`, `cockpit`), 6 neutral palettes (`gray`, `zinc`, `slate`, `stone`, `sand`, `midnight`), 3 densities, 6 radius scales, 3 elevations, and custom named colors.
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

| Subpath                 | Components                                                                                                                                                                                                                                                                | Optional peer dependencies             |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `tact-ui/diagrams`      | `TactDiagram`                                                                                                                                                                                                                                                             | `mermaid`, `dompurify`                 |
| `tact-ui/tour`          | `TactTour`, `useTactTour`                                                                                                                                                                                                                                                 | None                                   |
| `tact-ui/flow`          | `TactFlowCanvas`, `TactFlowPalette`                                                                                                                                                                                                                                       | `@xyflow/vue`                          |
| `tact-ui/flow/minimap`  | `TactFlowMinimap`                                                                                                                                                                                                                                                         | `@xyflow/vue`                          |
| `tact-ui/media`         | `TactVideoPlayer`, `TactAudioWaveform`                                                                                                                                                                                                                                    | —                                      |
| `tact-ui/media/video`   | `TactVideoPlayer`                                                                                                                                                                                                                                                         | —                                      |
| `tact-ui/media/audio`   | `TactAudioWaveform`                                                                                                                                                                                                                                                       | —                                      |
| `tact-ui/media/cropper` | `TactImageCropper`                                                                                                                                                                                                                                                        | `cropperjs`                            |
| `tact-ui/pdf`           | `TactPdfViewer`                                                                                                                                                                                                                                                           | `pdfjs-dist`                           |
| `tact-ui/qr`            | `TactQrCode`                                                                                                                                                                                                                                                              | `uqr`                                  |
| `tact-ui/qr/scanner`    | `TactQrScanner`                                                                                                                                                                                                                                                           | —                                      |
| `tact-ui/qr/decoder`    | `createJsQrDecoder`, `decodeImageDataWithJsQr`                                                                                                                                                                                                                            | `jsqr`                                 |
| `tact-ui/gantt`         | `TactGanttChart`                                                                                                                                                                                                                                                          | —                                      |
| `tact-ui/3d`            | `TactModelViewer`                                                                                                                                                                                                                                                         | `@google/model-viewer`                 |
| `tact-ui/confetti`      | `TactConfetti`, `useTactConfetti`                                                                                                                                                                                                                                         | `canvas-confetti`                      |
| `tact-ui/markdown`      | `TactMarkdown`, `TactMarkdownNavigation`, `TactStreamingMarkdown`                                                                                                                                                                                                         | `markdown-it`, `markdown-it-footnote`  |
| `tact-ui/charts`        | `TactAreaChart`, `TactBarChart`, `TactLineChart`, `TactDonutChart`, `TactSparkline`, `TactHeatmapChart`, `TactGaugeChart`, `TactRadarChart`, `TactFunnelChart`                                                                                                            | `echarts`                              |
| `tact-ui/code`          | `TactCodeBlock`, `TactCodeDiff`, `TactTerminalBlock`                                                                                                                                                                                                                      | `shiki`                                |
| `tact-ui/editor`        | `TactRichEditor`                                                                                                                                                                                                                                                          | `@tiptap/vue-3`, `@tiptap/starter-kit` |
| `tact-ui/table`         | `TactDataGrid`                                                                                                                                                                                                                                                            | `@tanstack/vue-table`                  |
| `tact-ui/forms`         | `TactSchemaForm`, `TactFormWizard`, `TactFieldArray`, `TactAutoForm`                                                                                                                                                                                                      | `vee-validate`, `zod`                  |
| `tact-ui/kanban`        | `TactKanbanBoard`                                                                                                                                                                                                                                                         | —                                      |
| `tact-ui/maps`          | `TactMap`                                                                                                                                                                                                                                                                 | `maplibre-gl`                          |
| `tact-ui/motion`        | `TactMotionTabs`, `TactMotionCard`, `TactMotionExpandCard`, `TactMotionReorder`, `TactMotionCounter`, `TactMotionMarquee`, `TactMotionTextReveal`, `TactMotionScrollProgress`, `TactMotionDrawerStack`, `TactMotionPresence`, `TactStaggerList`, `TactMotionScrollReveal` | `motion-v`                             |
| `tact-ui/dates-adv`     | `TactScheduler`                                                                                                                                                                                                                                                           | —                                      |

Install the peers for each addon you use. Import its stylesheet after the theme in your Tailwind CSS entry. Each stylesheet includes the component styles and Tailwind sources for that addon.

```css
@import "tailwindcss";
@import "tact-ui/theme.css";
@import "tact-ui/charts/style.css";
@import "tact-ui/kanban/style.css";
```

Import the components from the same subpaths:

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

Because each subpath and component is isolated, bundlers (Vite, Rollup, Rolldown, Webpack) tree-shake unused components cleanly and keep the core `tact-ui` bundle within its strict size budget (`pnpm check:size`). For Vite auto-imports without Nuxt, `tact-ui/resolver` provides a resolver for `unplugin-vue-components`.

### Markdown and streaming chat

Install `markdown-it` and `markdown-it-footnote`. Import `tact-ui/markdown/style.css` after your theme. The static renderer accepts Markdown source. The streaming renderer takes the entire accumulated string and batches updates by animation frame. Set `finished` when the response stops to reconcile the whole document.

```vue
<script setup lang="ts">
import { TactChatMessage } from "tact-ui"
import {
  type MarkdownHeading,
  TactMarkdown,
  TactMarkdownNavigation,
  TactStreamingMarkdown
} from "tact-ui/markdown"
import { ref } from "vue"

defineProps<{ article: string; response: string; done: boolean }>()
const items = ref<MarkdownHeading[]>([])
</script>

<template>
  <TactMarkdownNavigation
    :headings="items"
    label="Contents"
  />
  <TactMarkdown
    :source="article"
    heading-prefix="article-"
    @headings="items = $event"
  />
  <TactChatMessage role="assistant">
    <TactStreamingMarkdown
      :source="response"
      :finished="done"
    />
  </TactChatMessage>
</template>
```

Set `navigation="right"` for a built-in outline beside the article on wider screens, or `navigation="top"` to place it above the article. The default is `"off"` so you can use your own outline via `@headings`. Both outlines link to the section using `#article-search` or `#/route#article-search` for hash routes. Keep `headingPrefix` stable and unique per document for shared links. Hash routers must treat the second fragment as the section. `TactMarkdownNavigation` accepts `headings`, `label`, `depth`, `scrollContainer` and `offset`. Use `navigationLabel` and `navigationDepth` to configure the outline. Both renderers support `size="sm" | "md"`, `showCodeCopy` and `showCodeLanguage`.

For a completed response, call `replay()` on the TactStreamingMarkdown template ref. The default `replayMode="formatted"` reveals parsed text with formatting from the first character. Code blocks, formulas and images appear in one step. In `raw` mode the parser receives progressively longer Markdown prefixes, so unfinished syntax can show. Choose `replayStep="character"`, `"word"` or `"block"` and set `replaySpeed` in steps per second (default 30). Raw blocks split on blank lines.

Use `pause()`, `resume()`, `finish()` and the exposed `state` (idle, playing, paused) for custom controls. Listen for `@replay-end` on completion. Changing the speed takes effect during playback. Changing the source, mode or step resets playback. Live source updates still render as received.

Raw HTML stays text. Links allow relative paths, HTTP(S), mailto and tel. The editor's conversion targets editable TipTap documents. The renderer builds Vue nodes directly and supports footnotes, task lists and GitHub alerts. Custom slots and plugins are trusted application code.

- For highlighting, install Shiki, import `TactCodeBlock` from `tact-ui/code` and its stylesheet. Use `<template #code="{ code, lang }"><TactCodeBlock :code="code" :lang="lang" /></template>`.
- For math, install KaTeX, import `{ markdownMath }` from `tact-ui/markdown/math` and add `@import "tact-ui/markdown/math/style.css";`. Pass `:plugins="[markdownMath]"` for dollar-delimited inline and display formulas.
- For diagrams, provide a block plugin returning a Vue node when `lang === "mermaid" && closed`. Return undefined for other blocks to keep the default copyable source. The link slot receives `href` and rendered `children`.

## Diagrams

Install `mermaid@^11.17.2` and `dompurify@^3.5.2`. Import `tact-ui/diagrams/style.css` after your theme. The engine loads on the client when a diagram has content. SSR preserves the readable source.

```vue
<script setup lang="ts">
import { TactDiagram } from "tact-ui/diagrams"

const source = "flowchart LR\n  Draft --> Review --> Publish"
</script>

<template>
  <TactDiagram
    :source="source"
    title="Workflow"
    description="Review each draft before publishing."
  />
</template>
```

Use flowchart, sequenceDiagram, stateDiagram-v2, classDiagram, erDiagram or architecture-beta. The input limit is 50,000 characters and the Mermaid edge limit is 300. Configuration directives and external actions are disabled. The SVG is sanitized and displayed as an image. Mermaid can load KaTeX dynamically for math labels.

Set `height`, `zoomable`, `expandable`, `exportable`, `filename` and `pngScale` to control the view. Drag or use arrows to pan, + and - to zoom, 0 to reset. PNG exports are capped at 4096 pixels per side. Use the component ref's `exportFile("svg" | "png")` for a Blob. The rendered event includes svg, width and height. The error event receives an Error. Slots include loading and error (message, source).

For Markdown, install the Markdown peers separately and load its stylesheet. Use this slot with either markdown component to wait for a closed fence.

```vue
<script setup lang="ts">
import { TactDiagram } from "tact-ui/diagrams"
import { TactStreamingMarkdown } from "tact-ui/markdown"

defineProps<{ source: string }>()
</script>

<template>
  <TactStreamingMarkdown :source="source">
    <template #code="{ lang, closed, code }">
      <TactDiagram
        v-if="lang === 'mermaid' && closed"
        :source="code"
      />
      <pre v-else><code>{{ code }}</code></pre>
    </template>
  </TactStreamingMarkdown>
</template>
```

## Hotspot

Import `TactHotspot` from `tact-ui`. Omit `#trigger` for the pulsing dot or use `#marker` to change just the marker. The `#trigger` slot receives `open` and `disabled` and replaces the entire trigger. Supply a single focusable element or component that forwards attributes and events. For inline text use a button styled as text so Enter and Space work too.

```vue
<TactHotspot label="Theme settings" description="Choose a color preset.">
  <template #trigger="{ disabled }">
    <TactButton :disabled="disabled" variant="outline">Show hint</TactButton>
  </template>
</TactHotspot>
```

Use `v-model:open` to control visibility or the default slot's `close()` to dismiss custom content.

## Guided tour

Load `tact-ui/tour/style.css` after the theme. In Nuxt use the same CSS entry and mount the tour in a persistent layout for cross-route navigation.

```vue
<script setup lang="ts">
import { TactButton } from "tact-ui"
import { TactTour, type TourStep } from "tact-ui/tour"
import { ref } from "vue"

const open = ref(false)
const steps: TourStep[] = [
  { id: "begin", target: "#guide", title: "Welcome", description: "Review the workspace." },
  {
    id: "save",
    target: () => document.querySelector("#save"),
    title: "Save",
    side: "top",
    advanceOnClick: true
  }
]
</script>
<template>
  <TactButton
    id="guide"
    @click="open = true"
  >
    Start tour
  </TactButton>
  <TactButton id="save">Save</TactButton>
  <TactTour
    v-model="open"
    tour-id="workspace"
    :steps="steps"
  />
</template>
```

Each step needs a unique stable id. Use `beforeEnter: async signal => { await router.push("/settings"); if (signal.aborted) return }` to navigate first. The timeout includes the hook and target lookup (3000 ms by default). Missing targets skip forward unless `onMissing: "cancel"` is set. Interactive steps allow target focus. Use the default slot for content and actions for your own buttons. Set showProgress, showSkip, closeOnOverlay, padding, width and ui for presentation.

Set `disabled` to block automatic and manual starts and close an active tour without clearing its progress. Use `showDisable` for a separate opt-out action. With `persist` it applies to all tours sharing a userKey until `setDisabled(false)`. Listen to `@disable` for app-level preferences. Set `animated`, `duration`, `padding`, or per-step CSS `radius` to customize the spotlight.

The component ref and useTactTour expose start(id?), next(), back(), skip(), close() and reset(). Persistence is off by default. Set persist and userKey to resume after closing. Version changes isolate saved progress. Completion, skip and reset clear the current key. For callback storage pass a synchronous object with getItem(key), setItem(key, stepId) and removeItem(key). Storage failures emit error and the tour continues.

## Flow editor and diagram viewer

Install `pnpm add tact-ui @xyflow/vue@2.1.0` with Vue 3.5.27 or later in the 3.5 line. Import `tact-ui/flow/style.css` after the kit theme. For Nuxt, put the same styles in `css`. The server renders the shell and toolbar. Vue Flow mounts on the client. Give the container a width and use `height` to override the default 26rem.

```vue
<script setup lang="ts">
import { type FlowEdge, type FlowNode, type FlowViewport, TactFlowCanvas } from "tact-ui/flow"
import { ref } from "vue"

const nodes = ref<FlowNode[]>([
  {
    id: "a",
    type: "review",
    label: "Review",
    position: { x: 40, y: 120 },
    ports: [{ id: "out", direction: "output", type: "draft" }]
  },
  {
    id: "b",
    type: "release",
    label: "Publish",
    position: { x: 320, y: 120 },
    ports: [{ id: "in", direction: "input", type: "draft" }]
  }
])
const palette = nodes.value.slice()
const edges = ref<FlowEdge[]>([])
const viewport = ref<FlowViewport>()
const save = () =>
  JSON.stringify({ nodes: nodes.value, edges: edges.value, viewport: viewport.value })
</script>
<template>
  <TactFlowCanvas
    v-model:nodes="nodes"
    v-model:edges="edges"
    v-model:viewport="viewport"
    :snap="16"
    fit-on-mount
    prevent-cycles
    :palette="palette"
  >
    <template #node="{ node }">
      <strong v-if="node.type === 'review'">{{ node.label }}</strong>
      <span v-else>{{ node.label }}</span>
    </template>
  </TactFlowCanvas>
</template>
```

Store the result of `save()` in your application. Restore all three values before mounting, since an explicit viewport takes precedence over fit. Keep node and edge IDs unique and port IDs unique within each node. Keep custom `data` JSON-compatible. A link identifies source and target node IDs plus sourceHandle and targetHandle port IDs. Only outputs and inputs of the same type can connect. The synchronous `validateConnection(link, graph)` can veto a valid connection. Handle `@reject` to explain a domain rule. Record one snapshot per `@change` (insert, move, connect or delete), and use `@selection` for a separate inspector.

Use `readonly` for a pannable diagram, `disabled` to suspend interaction and `:controls="false"` for external controls. The template ref exposes fit, zoomIn, zoomOut, project, insert, connect and remove. The palette accepts templates keyed by type. An external TactFlowPalette can call insert on the canvas ref. For drag and drop, provide the same templates to the canvas. Replace the toolbar with the toolbar slot. Customize nodes with the node slot and edges with the edge slot. Use nodrag and nowheel classes on interactive content. Set grid to dots, lines or none, curve to bezier or step, and virtualize to cull offscreen elements on large diagrams.

For an overview, install the same peer, import `TactFlowMinimap` from `tact-ui/flow/minimap`, add `tact-ui/flow/minimap/style.css` and place `<TactFlowMinimap />` inside TactFlowCanvas. The basic editor does not import this component.

### Media Cropper, Video & Audio Players

Native players require no extra peer dependencies and can be imported together from `tact-ui/media` (or individually via `tact-ui/media/video` and `tact-ui/media/audio` with their matching `/style.css`).

The image cropper uses `cropperjs` (`^2.3.1`) as an optional peer and lives in `tact-ui/media/cropper` so apps using only video or audio never bundle `cropperjs`:

```bash
pnpm add cropperjs
```

```css
@import "tact-ui/media/cropper/style.css";
@import "tact-ui/media/video/style.css";
@import "tact-ui/media/audio/style.css";
```

- **Object URL ownership:** when you pass a `File` or `Blob`, the component creates and revokes its own object URL on source change and unmount. When you pass a `string` (including an external `blob:` URL), the host keeps ownership.
- **Lazy audio decoding:** `TactAudioWaveform` does not instantiate `AudioContext` on mount when `decodeOnLoad` is `false` (default) or when precomputed `peaks` are provided. For long recordings, pass `peaks` and `duration`.
- **Browser capabilities & fallbacks:** Picture-in-Picture and Fullscreen buttons render only when supported by the browser; blocked autoplay surfaces a non-fatal play prompt; CORS/codec errors show a retry state; `cropperjs` loads dynamically after mount so Nuxt/Vue SSR renders a deterministic shell without touching `HTMLElement`.

### PDF Viewer (`tact-ui/pdf`)

Install `pdfjs-dist` (`^6.5.438`, Apache-2.0) and import the addon stylesheet:

```bash
pnpm add pdfjs-dist
```

```css
@import "tact-ui/pdf/style.css";
```

Pass the matching worker URL explicitly so apps that do not use `tact-ui/pdf` never bundle PDF.js or its worker:

```vue
<script setup lang="ts">
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { TactPdfViewer } from "tact-ui/pdf"
</script>

<template>
  <TactPdfViewer
    src="/docs/report.pdf"
    :worker-url="pdfWorkerUrl"
  />
</template>
```

- **Nuxt / nested `baseURL`:** copy `node_modules/pdfjs-dist/build/pdf.worker.min.mjs` to `public/pdf.worker.min.mjs` (or import with `?url`) and resolve with `useRuntimeConfig().app.baseURL + "pdf.worker.min.mjs"`.
- **Optional assets:** `cMapUrl`, `standardFontDataUrl`, and `wasmUrl` are forwarded to PDF.js only when explicitly provided.
- **Security & search:** embedded document JS execution is disabled (`isEvalSupported: false`), canvas area is bounded by `maxCanvasPixels`, and text search operates on the PDF text layer (scanned PDFs without an embedded text layer render as images with 0 text matches).

### QR Code Generator & Scanner (`tact-ui/qr`)

QR generation, camera scanning, and software decoding live in three independent entrypoints so apps only bundle what they use:

- **Generator (`tact-ui/qr`):** requires `uqr` (`^0.1.3`, MIT) and `@import "tact-ui/qr/style.css";`. Renders SVG or Canvas from the same matrix with a minimum 4-module quiet zone, automatic `H` error correction when `logo` is set, integer PNG scaling, and dark-on-light contrast tokens in both light and dark themes.
- **Native camera scanner (`tact-ui/qr/scanner`):** zero extra peers, `@import "tact-ui/qr/scanner/style.css";`. Uses `getUserMedia` + native `BarcodeDetector` (after checking `"qr_code"` support), requires a user gesture and HTTPS secure context, supports camera switching, torch when supported, file upload fallback, and stops all tracks on scan (`single` mode), tab hide, or unmount.
- **Fallback software decoder (`tact-ui/qr/decoder`):** requires `jsqr` (`^1.4.0`, Apache-2.0). Pass `:decoder="createJsQrDecoder()"` to `<TactQrScanner>` for browsers without `BarcodeDetector`.

### Gantt Chart (`tact-ui/gantt`)

Zero additional peer dependencies (uses the core `@internationalized/date` peer, without importing `table` or `dates-adv`). Import `@import "tact-ui/gantt/style.css";` after the theme.

- **Calendar model:** all task dates use calendar days (`YYYY-MM-DD`) in a single project `timeZone` with half-open intervals `[start, endExclusive)`. A milestone has `milestone: true` and `start === endExclusive` (0 days). Leap years and DST transitions never shift day counts.
- **Dependencies & Critical Path:** supports `FS`, `SS`, and `FF` dependencies with optional positive/negative `lagDays`, cycle detection, and topological CPM (`slack === 0`).
- **Server & host ownership:** `TactGanttChart` never auto-shifts dependent tasks; edits emit `@task-change` with the single updated task and previous snapshot so the host persists or syncs with the server, while constraint violations revert cleanly and emit `@reject`.

### 3D Model Viewer (`tact-ui/3d`)

Install `@google/model-viewer` (`^4.4.0`, Apache-2.0) and import `@import "tact-ui/3d/style.css";`.

- **SSR & lazy registration:** custom element registration happens on the client via a shared singleton Promise (`registerModelViewer`) when the component enters the viewport; SSR renders a fixed-height poster shell without touching `customElements`.
- **Decoders & AR:** pass `dracoDecoderLocation`, `ktx2TranscoderLocation`, or `environmentImage` explicitly; AR launches only on explicit user action when supported; `prefers-reduced-motion` and offscreen visibility pause `autoRotate`.

### Confetti (`tact-ui/confetti`)

Install `canvas-confetti` (`^1.9.4`, ISC) and import `@import "tact-ui/confetti/style.css";`.

- **Theme-aware & reduced-motion safe:** reads `--ui-primary`/`--ui-secondary` from the nearest `TactProvider` at fire time and converts OKLCH to hex automatically; returns a resolved Promise immediately under `prefers-reduced-motion` and during SSR.
- **No `motion-v` dependency:** renders on its own decorative `aria-hidden` canvas (`useWorker: false` by default), coalesces rapid calls, and cleans up on tab hide, `reset()`, or unmount.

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
pnpm check:addons   # after build, test the packed library in isolated Vite and Nuxt apps (Chromium)
pnpm check:ci       # full local mirror of GitHub Actions CI (also run on pre-push)
```

See [CONTRIBUTING.md](https://github.com/davidaganov/tact-ui/blob/main/CONTRIBUTING.md) for branching, hooks, and PR requirements.

## License

[MIT](https://github.com/davidaganov/tact-ui/blob/main/LICENSE)
