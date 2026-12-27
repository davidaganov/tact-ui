<script setup lang="ts">
import { computed, ref } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { Copy, Download, X } from "@lucide/vue"
import { TactButton, TactDialog, TactScrollBlock, TactTabStrip, useToast } from "../../../../src"
import { type PlaygroundLang, usePlaygroundI18n } from "../../i18n"
import type { useThemeStudioDraft } from "../../themeStudio/draft"
import {
  STUDIO_EXPORT_FILES,
  studioCss,
  studioExport,
  type StudioExportFormat
} from "../../themeStudio/export"

const COPY = {
  en: {
    title: "Export theme",
    description: "Use this theme in an app, or keep an editable copy for Theme Studio.",
    close: "Close",
    copy: "Copy",
    download: "Download",
    formats: "Export formats",
    copied: "Copied",
    unavailable: "Clipboard unavailable. Select and copy the code below.",
    config:
      "Vue / Nuxt: import the config and pass it to TactProvider. Component defaults and token overrides are included.",
    css: "Import this file after tact-ui/theme.css. CSS carries the design tokens, but not component defaults or slot classes.",
    json: "Import this file back into Theme Studio to keep the base preset and individual overrides editable.",
    skipped: "Unsafe or unsupported token overrides omitted from CSS:"
  },
  ru: {
    title: "Экспорт темы",
    description: "Подключите тему в приложении или сохраните редактируемую копию для студии.",
    close: "Закрыть",
    copy: "Копировать",
    download: "Скачать",
    formats: "Форматы экспорта",
    copied: "Скопировано",
    unavailable: "Буфер обмена недоступен. Выделите и скопируйте код ниже.",
    config:
      "Vue / Nuxt: импортируйте конфиг и передайте его в TactProvider. Настройки компонентов и токенов сохраняются.",
    css: "Подключите файл после tact-ui/theme.css. CSS переносит токены, но не настройки компонентов и классы слотов.",
    json: "Импортируйте файл обратно в студию, чтобы менять базовый пресет и отдельные переопределения.",
    skipped: "Небезопасные или неподдерживаемые токены исключены из CSS:"
  }
} as const

const SAMPLES: Record<StudioExportFormat, string> = {
  config: 'import uiConfig from "./ui.config"\n\n<TactProvider v-bind="uiConfig">…</TactProvider>',
  css: '@import "tailwindcss";\n@import "tact-ui/theme.css";\n@import "./theme.css";',
  json: ""
}

const OPTIONS = [
  { value: "config", label: "ui.config.ts" },
  { value: "css", label: "CSS" },
  { value: "json", label: "JSON" }
]

const props = defineProps<{
  editor: ReturnType<typeof useThemeStudioDraft>
  lang?: PlaygroundLang
}>()

const open = defineModel<boolean>("open", { default: false })

const { lang: preferredLanguage } = usePlaygroundI18n()
const toast = useToast()

const format = ref<StudioExportFormat>("config")

const label = computed(() => COPY[props.lang ?? preferredLanguage.value])
const draft = computed(() => props.editor.draft.value)
const theme = computed(() => props.editor.theme.value)
const activeCode = computed(() => studioExport(format.value, draft.value, theme.value))
const fileName = computed(() => STUDIO_EXPORT_FILES[format.value])
const skipped = computed(() =>
  format.value === "css" ? studioCss(theme.value, draft.value.overrides.tokens).skipped : 0
)

const handleClose = () => {
  open.value = false
}

const handleCopyCode = async () => {
  try {
    await navigator.clipboard.writeText(activeCode.value)
    toast.success(`${label.value.copied}: ${fileName.value}`)
  } catch {
    toast.info(label.value.unavailable)
  }
}

const handleDownloadCode = () => {
  const blob = new Blob([activeCode.value], {
    type: fileName.value.endsWith(".json") ? "application/json" : "text/plain;charset=utf-8"
  })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = fileName.value
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
</script>

<template>
  <tact-dialog
    v-model="open"
    max-width="max-w-2xl"
    test-id="studio-export-dialog"
  >
    <div class="space-y-5">
      <div class="flex items-start justify-between gap-4">
        <div class="space-y-1">
          <dialog-title class="text-h4 text-fg-900 font-semibold">{{ label.title }}</dialog-title>
          <dialog-description class="text-body-sm text-fg-500">
            {{ label.description }}
          </dialog-description>
        </div>
        <tact-button
          size="sm"
          variant="ghost"
          color="neutral"
          :icon="X"
          :aria-label="label.close"
          @click="handleClose"
        />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <tact-tab-strip
          v-model="format"
          rounded="md"
          :aria-label="label.formats"
          :options="OPTIONS"
        />
        <div class="flex items-center gap-2">
          <tact-button
            size="sm"
            variant="outline"
            data-testid="studio-export-copy"
            :prepend-icon="Copy"
            @click="handleCopyCode"
          >
            {{ label.copy }}
          </tact-button>
          <tact-button
            size="sm"
            data-testid="studio-export-download"
            :prepend-icon="Download"
            @click="handleDownloadCode"
          >
            {{ label.download }}
          </tact-button>
        </div>
      </div>

      <div class="space-y-2">
        <p class="text-body-sm text-fg-500">{{ label[format] }}</p>
        <pre
          v-if="SAMPLES[format]"
          class="text-fg-700 min-w-0 overflow-x-auto font-mono text-xs leading-5"
          >{{ SAMPLES[format] }}</pre>
        <p
          v-if="skipped"
          role="status"
          class="text-body-sm text-warning-ink"
        >
          {{ label.skipped }} {{ skipped }}
        </p>
      </div>

      <tact-scroll-block
        orientation="both"
        max-height="45vh"
        class="border-border-200 bg-background rounded-lg border"
      >
        <pre
          class="text-fg-700 w-max min-w-full p-4 font-mono text-xs leading-6"
          data-testid="studio-export-code"
        ><code>{{ activeCode }}</code></pre>
      </tact-scroll-block>
    </div>
  </tact-dialog>
</template>
