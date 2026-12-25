<script setup lang="ts" generic="T extends OptionPickerItem = OptionPickerItem">
import { computed, useAttrs } from "vue"
import { Globe } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import type {
  ButtonSize,
  ButtonVariant,
  OptionPickerGroup,
  OptionPickerItem,
  OptionPickerVariant,
  UiColor
} from "../../types"
import BaseOptionPickerDialog from "../base/dialog/BaseOptionPickerDialog.vue"
import UiButton from "./UiButton.vue"
import UiLocaleFlag from "./UiLocaleFlag.vue"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    locales: readonly T[]
    selectedLocale?: string
    label?: string
    color?: UiColor
    variant?: ButtonVariant
    size?: ButtonSize
    title?: string
    ariaLabel?: string
    dialogTitle?: string
    dialogHint?: string
    dialogVariant?: OptionPickerVariant
    showFlags?: boolean
    excludedLocales?: readonly string[]
    groupBy?: (items: readonly T[], search: string) => OptionPickerGroup<T>[]
  }>(),
  {
    color: undefined,
    selectedLocale: "",
    label: undefined,
    variant: "ghost",
    size: "sm",
    title: undefined,
    ariaLabel: undefined,
    dialogTitle: undefined,
    dialogHint: undefined,
    dialogVariant: "simple",
    showFlags: false,
    excludedLocales: () => [],
    groupBy: undefined
  }
)

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  select: [locale: T]
}>()

const attrs = useAttrs()
const { messages } = useUiKitConfig()

const resolvedTitle = computed(() => props.title ?? messages.value.localePicker.switchLanguage)
const resolvedAriaLabel = computed(() => props.ariaLabel ?? props.label ?? resolvedTitle.value)
const resolvedDialogTitle = computed(() => props.dialogTitle ?? messages.value.localePicker.title)
const resolvedDialogHint = computed(() => props.dialogHint ?? messages.value.localePicker.hint)
const showTriggerFlag = computed(() => Boolean(props.showFlags && props.selectedLocale))

const buttonClass = computed(() =>
  cn(
    !props.label && "overflow-hidden",
    showTriggerFlag.value &&
      props.label &&
      (props.size === "lg"
        ? "ps-(--ui-control-inset-lg) pe-(--ui-control-px-lg)"
        : props.size === "md"
          ? "ps-(--ui-control-inset-md) pe-(--ui-control-px-md)"
          : "ps-(--ui-control-inset-sm) pe-(--ui-control-px-sm)"),
    attrs.class as string
  )
)

const handleOpenDialog = () => {
  open.value = true
}

const handleSelect = (locale: T) => {
  emit("select", locale)
}
</script>

<template>
  <ui-button
    v-bind="attrs"
    :color="props.color"
    :variant="props.variant"
    :size="props.size"
    :class="buttonClass"
    :icon="!props.label && !showTriggerFlag ? Globe : !props.label"
    :prepend-icon="props.label && !showTriggerFlag ? Globe : undefined"
    :aria-label="resolvedAriaLabel"
    :title="resolvedTitle"
    @click="handleOpenDialog"
  >
    <ui-locale-flag
      v-if="showTriggerFlag"
      :code="props.selectedLocale"
      size="sm"
    />
    <template v-if="props.label">
      {{ props.label }}
    </template>
  </ui-button>

  <base-option-picker-dialog
    v-model="open"
    :items="props.locales"
    :excluded-values="props.excludedLocales"
    :selected-value="props.selectedLocale"
    :title="resolvedDialogTitle"
    :hint="resolvedDialogHint"
    :search-placeholder="messages.localePicker.searchPlaceholder"
    :empty-text="messages.localePicker.empty"
    :variant="props.dialogVariant"
    :group-by="props.groupBy"
    @select="handleSelect"
  >
    <template
      v-if="props.showFlags"
      #leading="{ item }"
    >
      <ui-locale-flag
        :code="item.value"
        size="md"
      />
    </template>
    <template
      v-if="props.showFlags"
      #trailing="{ item }"
    >
      <span class="text-fg-400 ml-auto shrink-0 text-[10px] font-semibold tracking-tight uppercase">
        {{ String(item.badge ?? item.value).toUpperCase() }}
      </span>
    </template>
  </base-option-picker-dialog>
</template>
