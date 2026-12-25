<script setup lang="ts">
import { computed, ref } from "vue"
import { DialogTitle } from "reka-ui"
import {
  AppKitProvider,
  BaseCollapse,
  type ButtonSize,
  type ButtonVariant,
  type CardVariant,
  defineUiKitConfig,
  type InputVariant,
  UiAlert,
  UiButton,
  UiCard,
  type UiColor,
  UiDatePicker,
  UiDialog,
  UiInput,
  UiSelect,
  UiStatusBadge,
  UiTextarea
} from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { optionsFor } from "../options"

const { t, kitLocale } = usePlaygroundI18n()

const colors: UiColor[] = [
  "primary",
  "secondary",
  "neutral",
  "success",
  "warning",
  "danger",
  "info"
]
const variants: ButtonVariant[] = ["solid", "soft", "outline", "ghost", "link"]
const sizes: ButtonSize[] = ["xxs", "xs", "sm", "md", "lg"]
const fields: InputVariant[] = ["outlined", "filled", "underlined", "ghost"]
const cards: CardVariant[] = ["outlined", "elevated", "flat", "tinted", "glass"]
const color = ref<UiColor>("primary")
const variant = ref<ButtonVariant>("solid")
const size = ref<ButtonSize>("md")
const fieldSize = ref<"sm" | "md" | "lg">("md")
const team = ref("design")
const field = ref<InputVariant>("outlined")
const card = ref<CardVariant>("elevated")
const open = ref(false)
const configOpen = ref(false)
const name = ref("Studio")
const config = computed(() =>
  defineUiKitConfig({
    components: {
      Button: { color: color.value, variant: variant.value, size: size.value },
      Input: { variant: field.value, size: fieldSize.value },
      Select: { size: fieldSize.value },
      DatePicker: { size: fieldSize.value },
      Textarea: { rows: 2, resize: "vertical", ui: { label: "text-primary-500" } },
      Card: { variant: card.value },
      StatusBadge: { color: color.value, variant: "dot" },
      Alert: { color: color.value, variant: "accent" }
    }
  })
)
const showDialog = () => {
  open.value = true
}
const closeDialog = () => {
  open.value = false
}
</script>

<template>
  <ui-card class="space-y-5">
    <div>
      <h2 class="text-h4 text-fg-900">{{ t.components.defaultsTitle }}</h2>
      <p class="text-body-sm text-fg-700 mt-1">
        {{ t.components.defaultsSubtitle }}
      </p>
    </div>
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      <ui-select
        v-model="color"
        label="Color"
        width="w-full"
        :options="optionsFor(colors)"
      />
      <ui-select
        v-model="variant"
        label="Button"
        width="w-full"
        :options="optionsFor(variants)"
      />
      <ui-select
        v-model="size"
        label="Size"
        width="w-full"
        :options="optionsFor(sizes)"
      />
      <ui-select
        v-model="field"
        label="Input"
        width="w-full"
        :options="optionsFor(fields)"
      />
      <ui-select
        v-model="fieldSize"
        label="Fields"
        width="w-full"
        :options="optionsFor(['sm', 'md', 'lg'])"
      />
      <ui-select
        v-model="card"
        label="Card"
        width="w-full"
        :options="optionsFor(cards)"
      />
    </div>
    <app-kit-provider
      v-bind="config"
      :locale="kitLocale"
    >
      <div class="grid gap-5 rounded-xl bg-background p-4 md:grid-cols-2 sm:p-6">
        <ui-card class="space-y-4">
          <div class="flex flex-wrap justify-between items-center gap-2">
            <h3 class="font-semibold">Workspace</h3>
            <ui-status-badge label="Draft" />
          </div>
          <ui-input
            v-model="name"
            label="Workspace name"
          />
          <ui-select
            label="Team"
            v-model="team"
            width="w-full"
            :options="optionsFor(['design', 'engineering'])"
          />
          <ui-date-picker label="Start date" />
          <ui-textarea
            label="Project notes"
            placeholder="Add a note"
          />
          <div class="flex flex-wrap items-center justify-end gap-2">
            <ui-button
              color="neutral"
              variant="ghost"
              @click="name = 'Studio'"
            >
              Cancel
            </ui-button>
            <ui-button @click="showDialog">Preview</ui-button>
          </div>
        </ui-card>
        <div class="min-w-0 space-y-4 self-center">
          <ui-alert title="Local configuration">
            This section inherits the dialog backdrop from the app.
          </ui-alert>
          <div class="flex flex-wrap gap-2">
            <ui-button
              v-for="style in variants"
              :key="style"
              :variant="style"
              @click="showDialog"
            >
              {{ style }}
            </ui-button>
          </div>
        </div>
      </div>
      <ui-dialog v-model="open">
        <dialog-title class="text-h5 break-words">{{ name || "Workspace" }}</dialog-title>
        <p class="my-4 text-body-sm">
          The button inherits the preview settings inside this portal.
        </p>
        <ui-button @click="closeDialog">Close</ui-button>
      </ui-dialog>
    </app-kit-provider>
    <base-collapse
      v-model="configOpen"
      :summary="t.components.viewConfig"
    >
      <pre
        class="bg-background text-fg-700 overflow-auto rounded-md p-4 font-mono text-xs leading-6"
      >
defineUiKitConfig({{ JSON.stringify(config, null, 2) }})</pre>
    </base-collapse>
  </ui-card>
</template>
