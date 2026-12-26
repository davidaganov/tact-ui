<script setup lang="ts">
import { computed, ref } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { Copy, Download, X } from "@lucide/vue"
import {
  TactButton,
  TactDialog,
  TactScrollBlock,
  TactTabStrip,
  type UiTheme,
  uiThemeCss,
  useToast
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"

const props = defineProps<{ theme: UiTheme }>()
const open = defineModel<boolean>({ default: false })
const toast = useToast()
const { t } = usePlaygroundI18n()

const format = ref<"config" | "css" | "json">("config")

const configCode = computed(
  () =>
    'import { defineUiKitConfig } from "tact-ui"\n\nexport default defineUiKitConfig(' +
    JSON.stringify(props.theme, null, 2) +
    ")\n"
)

const cssCode = computed(() => uiThemeCss(props.theme))
const jsonCode = computed(() => JSON.stringify(props.theme, null, 2) + "\n")

const activeCode = computed(() => {
  if (format.value === "css") return cssCode.value
  if (format.value === "json") return jsonCode.value
  return configCode.value
})

const fileName = computed(() => {
  if (format.value === "css") return "theme.css"
  if (format.value === "json") return "theme.json"
  return "ui.config.ts"
})

const handleCopy = async () => {
  try {
    await navigator.clipboard.writeText(activeCode.value)
    toast.success(`Copied ${fileName.value}`)
  } catch {
    toast.info("Select and copy the snippet below")
  }
}

const handleDownload = () => {
  const href = URL.createObjectURL(
    new Blob([activeCode.value], { type: "text/plain;charset=utf-8" })
  )
  const link = document.createElement("a")
  link.href = href
  link.download = fileName.value
  link.click()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}

const handleClose = () => {
  open.value = false
}
</script>

<template>
  <tact-dialog
    v-model="open"
    max-width="max-w-2xl"
  >
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-4">
        <div>
          <dialog-title class="text-h4 text-fg-900 font-semibold">
            {{ t.themes.exportDialog.title }}
          </dialog-title>
          <dialog-description class="text-body-sm text-fg-500 mt-0.5">
            {{ t.themes.exportDialog.description }}
          </dialog-description>
        </div>
        <tact-button
          variant="ghost"
          size="sm"
          :icon="X"
          :aria-label="t.themes.actions.close"
          @click="handleClose"
        />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <tact-tab-strip
          v-model="format"
          rounded="md"
          :options="[
            { value: 'config', label: 'ui.config.ts' },
            { value: 'css', label: 'theme.css' },
            { value: 'json', label: 'JSON' }
          ]"
        />
        <div class="flex items-center gap-2">
          <tact-button
            size="sm"
            variant="outline"
            :prepend-icon="Copy"
            @click="handleCopy"
          >
            {{ t.themes.actions.copy }}
          </tact-button>
          <tact-button
            size="sm"
            :prepend-icon="Download"
            @click="handleDownload"
          >
            {{ t.themes.actions.download }}
          </tact-button>
        </div>
      </div>

      <tact-scroll-block
        orientation="both"
        max-height="52vh"
        class="border-border-200 bg-background rounded-lg border"
      >
        <pre class="text-fg-700 w-max min-w-full p-4 font-mono text-xs leading-6">{{
          activeCode
        }}</pre>
      </tact-scroll-block>
    </div>
  </tact-dialog>
</template>
