import { peerDependencies } from "../../package.json"
import registry from "../../scripts/addons.json"
import type { UiTheme } from "../../src/types/theme.interface"
import { isViewportIsolated } from "./samples"

export interface StackBlitzProjectInput {
  title: string
  description?: string
  appCode: string
  component: string
  theme: UiTheme
  dark: boolean
}

export const previewLayout = (component: string): "centered" | "padded" | "fullscreen" => {
  if (isViewportIsolated(component)) return "fullscreen"
  if (
    /Flow|Media|Cropper|Player|Waveform|Pdf|QrScanner|Gantt|ModelViewer|Confetti|Table|Calendar|Form|Card|Layout|Panel|Chart|Feed|Section|Header|Composer|Prose|Container|Tree/.test(
      component
    )
  )
    return "padded"
  return "centered"
}

const selectedAddons = (appCode: string) =>
  registry.filter(
    ({ id }) => appCode.includes('"tact-ui/' + id + '"') || appCode.includes("'tact-ui/" + id + "'")
  )

const packageJson = (appCode: string) => {
  const versions: Record<string, string> = peerDependencies
  const packages = selectedAddons(appCode).flatMap(({ peers }) => peers)
  return JSON.stringify(
    {
      name: "tact-ui-sandbox",
      private: true,
      type: "module",
      scripts: {
        dev: "vite",
        build: "vite build"
      },
      dependencies: {
        "@internationalized/date": "^3.12.0",
        "@lucide/vue": "^1.75.0",
        "@vueuse/core": "^14.0.0",
        "reka-ui": "^2.12.0",
        "tact-ui": "latest",
        vue: "^3.5.0",
        ...Object.fromEntries(packages.map((name) => [name, versions[name]]))
      },
      devDependencies: {
        "@tailwindcss/vite": "^4.0.0",
        "@vitejs/plugin-vue": "^6.0.0",
        tailwindcss: "^4.0.0",
        vite: "^8.0.0"
      }
    },
    null,
    2
  )
}

const VITE_CONFIG = `import tailwindcss from "@tailwindcss/vite"
import vue from "@vitejs/plugin-vue"
import { defineConfig } from "vite"

export default defineConfig({
  plugins: [vue(), tailwindcss()]
})
`

const INDEX_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>TactUI Sandbox</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
`

const MAIN_TS = `import "./style.css"
import { createApp } from "vue"
import { createToast } from "tact-ui"
import Sandbox from "./Sandbox.vue"

createApp(Sandbox).use(createToast()).mount("#app")
`

const SANDBOX_VUE = `<script setup lang="ts">
import { TactProvider, type UiTheme } from "tact-ui"
import App from "./App.vue"
import settings from "./preview-settings.json"

const theme: UiTheme = settings.theme as UiTheme
const scheme = settings.dark ? "dark" : "light"
</script>

<template>
  <TactProvider v-bind="theme" :scheme="scheme">
    <main class="preview-canvas" :data-layout="settings.layout">
      <App />
    </main>
  </TactProvider>
</template>
`

const styleCss = (extraStyles: string) => `@import "tailwindcss";
@import "tact-ui/tokens.css";
@import "tact-ui/theme.css";
${extraStyles}

html, body, #app { min-height: 100%; margin: 0; }
.preview-canvas {
  box-sizing: border-box;
  min-height: 100dvh;
  background: var(--ui-bg);
  color: var(--ui-fg);
}
.preview-canvas[data-layout="centered"] {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--ui-space-3, 0.75rem);
  padding: 1.5rem;
}
.preview-canvas[data-layout="padded"] { padding: clamp(1rem, 4vw, 3rem); }
`

const addField = (form: HTMLFormElement, name: string, value: string) => {
  const input = document.createElement("input")
  input.type = "hidden"
  input.name = name
  input.value = value
  form.appendChild(input)
}

export const openInStackBlitz = ({
  title,
  description,
  appCode,
  component,
  theme,
  dark
}: StackBlitzProjectInput) => {
  const form = document.createElement("form")
  form.method = "POST"
  form.action = "https://stackblitz.com/run?file=src%2FApp.vue"
  form.target = "_blank"

  addField(form, "project[template]", "node")
  addField(form, "project[title]", title)
  addField(form, "project[description]", description ?? "TactUI live example")
  addField(form, "project[files][package.json]", packageJson(appCode))
  addField(form, "project[files][vite.config.ts]", VITE_CONFIG)
  addField(form, "project[files][index.html]", INDEX_HTML)
  addField(form, "project[files][src/main.ts]", MAIN_TS)
  const extraStyles = selectedAddons(appCode)
    .map((a) => '@import "tact-ui/' + a.id + '/style.css";')
    .join("\n")
  addField(form, "project[files][src/style.css]", styleCss(extraStyles))
  addField(form, "project[files][src/Sandbox.vue]", SANDBOX_VUE)
  addField(
    form,
    "project[files][src/preview-settings.json]",
    JSON.stringify(
      {
        theme,
        dark,
        layout: previewLayout(component)
      },
      null,
      2
    )
  )
  addField(form, "project[files][src/App.vue]", appCode)

  document.body.appendChild(form)
  form.submit()
  document.body.removeChild(form)
}
