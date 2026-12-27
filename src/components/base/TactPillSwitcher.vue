<script setup lang="ts">
import { computed } from "vue"
import { ChevronRight, Power, Trash2, X } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import type { PillGroupOption } from "../../types"
import TactIcon from "../ui/TactIcon.vue"
import TactPillGroup from "../ui/TactPillGroup.vue"

const props = withDefaults(
  defineProps<{
    modelValue: string
    items: readonly (string | PillGroupOption)[]
    variant?: "filter" | "editor"
    availableItems?: ReadonlySet<string> | readonly string[]
    publishedItems?: ReadonlySet<string> | readonly string[]
    modifiedItems?: ReadonlySet<string> | readonly string[]
    selectionMode?: boolean
    selectedItems?: readonly string[]
    disabledItems?: readonly string[]
    mutedItems?: readonly string[]
    lockedItem?: string
    toggleBusy?: boolean
    canToggleItem?: boolean
    enableLabel?: string
    disableLabel?: string
    deleteLabel?: string
  }>(),
  {
    variant: "filter",
    selectionMode: false,
    lockedItem: "",
    toggleBusy: false,
    canToggleItem: false,
    enableLabel: undefined,
    disableLabel: undefined,
    deleteLabel: undefined,
    availableItems: () => new Set<string>(),
    publishedItems: () => new Set<string>(),
    modifiedItems: () => new Set<string>(),
    selectedItems: () => [],
    disabledItems: () => [],
    mutedItems: () => []
  }
)

const emit = defineEmits<{
  "update:modelValue": [value: string]
  "update:selectedItems": [value: string[]]
  "enable-item": [value: string]
  "disable-item": [value: string]
  "delete-item": [value: string]
}>()

const { messages } = useUiKitConfig()

const options = computed<PillGroupOption[]>(() =>
  props.items.map((item) => (typeof item === "string" ? { value: item, label: item } : item))
)

const resolvedEnableLabel = computed(() => props.enableLabel ?? messages.value.common.enable)
const resolvedDisableLabel = computed(() => props.disableLabel ?? messages.value.common.disable)
const resolvedDeleteLabel = computed(() => props.deleteLabel ?? messages.value.media.remove)

const inSet = (source: ReadonlySet<string> | readonly string[] | undefined, value: string) => {
  if (!source) return false
  return "has" in source ? source.has(value) : source.includes(value)
}

const hasItem = (value: string) => inSet(props.availableItems, value)
const isPublishedItem = (value: string) => inSet(props.publishedItems, value)
const isModifiedItem = (value: string) => inSet(props.modifiedItems, value)

const isMutedItem = (value: string) => {
  return props.mutedItems.some((entry) => entry.toLowerCase() === value.toLowerCase())
}

const itemDotClass = (value: string, selected: boolean) => {
  if (isModifiedItem(value)) return selected ? "bg-sky-300" : "bg-sky-500"
  if (isPublishedItem(value)) return selected ? "bg-emerald-300" : "bg-emerald-500"
  return selected ? "bg-amber-300" : "bg-amber-500"
}

const handleUpdate = (value: string) => {
  emit("update:modelValue", value)
}

const handleToggle = (value: string) => {
  const next = new Set(props.selectedItems)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  emit("update:selectedItems", [...next])
}

const handleActivateItem = (value: string) => {
  if (value === props.modelValue) return
  emit("update:modelValue", value)
}

const handleToggleItemStatus = (value: string) => {
  if (isMutedItem(value)) {
    emit("enable-item", value)
  } else {
    emit("disable-item", value)
  }
}

const handleDeleteItem = (value: string) => {
  emit("delete-item", value)
}
</script>

<template>
  <tact-pill-group
    :disabled-values="props.selectionMode ? props.disabledItems : []"
    :model-value="props.modelValue"
    :muted-values="props.mutedItems"
    :options="options"
    :selected-values="props.selectionMode ? props.selectedItems : undefined"
    :variant="props.variant"
    @toggle="handleToggle"
    @update:model-value="handleUpdate"
  >
    <template #prefix="{ option, selected }">
      <span
        v-if="props.variant === 'editor' && hasItem(option.value)"
        class="size-1.5 rounded-xs"
        :class="itemDotClass(option.value, selected)"
      />
    </template>
    <template #suffix="{ option, selected }">
      <button
        v-if="
          props.canToggleItem &&
          !props.selectionMode &&
          props.modelValue === option.value &&
          option.value !== props.lockedItem
        "
        type="button"
        class="inline-flex h-full min-h-(--ui-control-h-xs) cursor-pointer items-center border-l px-1.5 py-1 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-current focus-visible:outline-none disabled:cursor-not-allowed"
        :aria-label="isMutedItem(option.value) ? resolvedEnableLabel : resolvedDisableLabel"
        :class="
          selected
            ? 'border-current/25 hover:bg-current/10'
            : 'border-border-200 text-fg-500 hover:bg-surface-100 hover:text-fg'
        "
        :disabled="props.toggleBusy"
        :title="isMutedItem(option.value) ? resolvedEnableLabel : resolvedDisableLabel"
        @click="handleToggleItemStatus(option.value)"
      >
        <tact-icon
          :icon="isMutedItem(option.value) ? Power : X"
          :size="12"
        />
      </button>
      <button
        v-if="
          props.canToggleItem &&
          !props.selectionMode &&
          props.modelValue === option.value &&
          isMutedItem(option.value)
        "
        type="button"
        class="inline-flex h-full min-h-(--ui-control-h-xs) cursor-pointer items-center border-l px-1.5 py-1 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-current focus-visible:outline-none disabled:cursor-not-allowed"
        :aria-label="resolvedDeleteLabel"
        :class="
          selected
            ? 'border-current/25 hover:bg-current/10'
            : 'border-border-200 text-fg-500 hover:bg-danger-light hover:text-danger-ink'
        "
        :disabled="props.toggleBusy"
        :title="resolvedDeleteLabel"
        @click="handleDeleteItem(option.value)"
      >
        <tact-icon
          :icon="Trash2"
          :size="12"
        />
      </button>
      <button
        v-if="props.selectionMode"
        type="button"
        class="inline-flex h-full min-h-(--ui-control-h-xs) items-center border-l px-1.5 py-1 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-current focus-visible:outline-none disabled:cursor-not-allowed"
        :aria-label="option.label.toUpperCase()"
        :class="
          selected
            ? 'border-current/25 hover:bg-current/10'
            : 'border-border-200 text-fg-500 hover:bg-surface-100 hover:text-fg'
        "
        :title="option.label.toUpperCase()"
        @click="handleActivateItem(option.value)"
      >
        <tact-icon
          :icon="ChevronRight"
          :size="12"
        />
      </button>
    </template>
  </tact-pill-group>
</template>
