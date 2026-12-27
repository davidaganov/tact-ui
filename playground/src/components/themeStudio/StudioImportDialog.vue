<script setup lang="ts">
import { ref, watch } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { Upload } from "@lucide/vue"
import { TactAlert, TactButton, TactDialog, TactTextarea } from "../../../../src"
import { parseStudioPasteImport } from "../../themeStudio/export"

const props = defineProps<{ lang: "en" | "ru" }>()
const open = defineModel<boolean>("open", { default: false })
const emit = defineEmits<{
  import: [payload: unknown]
  uploadFile: []
}>()

const text = ref("")
const error = ref("")

const copy = {
  en: {
    title: "Import theme",
    description:
      "Paste TactUI JSON, defineUiKitConfig(...), or CSS variables (:root { --primary: ...; --ui-*: ...; }).",
    placeholder: ":root {\n  --primary: #7251b5;\n  --ui-card-radius: 12px;\n}",
    upload: "Upload file…",
    cancel: "Cancel",
    apply: "Import",
    invalid: "Could not parse theme. Paste valid JSON, ui.config.ts, or CSS variables."
  },
  ru: {
    title: "Импорт темы",
    description:
      "Вставь JSON TactUI, defineUiKitConfig(...) или CSS-переменные (:root { --primary: ...; --ui-*: ...; }).",
    placeholder: ":root {\n  --primary: #7251b5;\n  --ui-card-radius: 12px;\n}",
    upload: "Выбрать файл…",
    cancel: "Отмена",
    apply: "Импортировать",
    invalid: "Не удалось распознать тему. Вставь корректный JSON, ui.config.ts или CSS-переменные."
  }
} as const

const handleImport = () => {
  try {
    const parsed = parseStudioPasteImport(text.value)
    error.value = ""
    emit("import", parsed)
    text.value = ""
    open.value = false
  } catch {
    error.value = copy[props.lang].invalid
  }
}

const handleUpload = () => {
  open.value = false
  emit("uploadFile")
}

watch(open, (isOpen) => {
  if (!isOpen) error.value = ""
})
</script>

<template>
  <tact-dialog
    v-model="open"
    max-width="max-w-lg"
  >
    <div class="space-y-4">
      <div>
        <dialog-title class="text-h4 text-fg-900 font-semibold">
          {{ copy[props.lang].title }}
        </dialog-title>
        <dialog-description class="text-body-sm text-fg-500 mt-1">
          {{ copy[props.lang].description }}
        </dialog-description>
      </div>

      <tact-alert
        v-if="error"
        color="danger"
        variant="soft"
      >
        {{ error }}
      </tact-alert>

      <tact-textarea
        v-model="text"
        :label="copy[props.lang].title"
        label-position="hidden"
        :rows="9"
        :placeholder="copy[props.lang].placeholder"
        class="font-mono text-xs"
      />

      <div class="flex flex-wrap items-center justify-between gap-2">
        <tact-button
          size="sm"
          variant="outline"
          color="neutral"
          :prepend-icon="Upload"
          @click="handleUpload"
        >
          {{ copy[props.lang].upload }}
        </tact-button>
        <div class="flex items-center gap-2">
          <tact-button
            size="sm"
            variant="ghost"
            color="neutral"
            @click="open = false"
          >
            {{ copy[props.lang].cancel }}
          </tact-button>
          <tact-button
            size="sm"
            :disabled="!text.trim()"
            @click="handleImport"
          >
            {{ copy[props.lang].apply }}
          </tact-button>
        </div>
      </div>
    </div>
  </tact-dialog>
</template>
