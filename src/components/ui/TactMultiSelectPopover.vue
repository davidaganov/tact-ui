<script setup lang="ts">
import { computed, ref } from "vue"
import { Plus } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import type { UiSelectOption } from "../../types"
import TactButton from "./TactButton.vue"
import TactCheckbox from "./TactCheckbox.vue"
import TactIcon from "./TactIcon.vue"
import TactInput from "./TactInput.vue"
import TactPopover from "./TactPopover.vue"

const props = withDefaults(
  defineProps<{
    options: readonly UiSelectOption[]
    title?: string
    emptyText?: string
    creatable?: boolean
    createPlaceholder?: string
    addLabel?: string
    searchable?: boolean
    searchPlaceholder?: string
    side?: "top" | "right" | "bottom" | "left"
    align?: "start" | "center" | "end"
    width?: string
  }>(),
  {
    title: undefined,
    emptyText: undefined,
    creatable: false,
    createPlaceholder: undefined,
    addLabel: undefined,
    searchable: false,
    searchPlaceholder: undefined,
    side: "bottom",
    align: "end",
    width: "w-64"
  }
)

const selected = defineModel<string[]>({ default: () => [] })
const { groupAttrs } = useFormControl(selected)
const open = defineModel<boolean>("open", { default: false })

const emit = defineEmits<{
  toggle: [value: string]
  create: [label: string]
}>()

const { messages } = useUiKitConfig()
const resolvedCreatePlaceholder = computed(
  () => props.createPlaceholder ?? messages.value.common.newItem
)
const resolvedSearchPlaceholder = computed(
  () => props.searchPlaceholder ?? messages.value.common.search
)
const resolvedAddLabel = computed(() => props.addLabel ?? messages.value.common.addItem)

const searchQuery = ref("")
const newItemLabel = ref("")

const selectedSet = computed(() => new Set(selected.value))

const filteredOptions = computed(() => {
  if (!props.searchable || !searchQuery.value.trim()) return props.options
  const q = searchQuery.value.trim().toLowerCase()
  return props.options.filter(
    (opt) => opt.label.toLowerCase().includes(q) || opt.value.toLowerCase().includes(q)
  )
})

const handleToggle = (value: string) => {
  const next = selectedSet.value.has(value)
    ? selected.value.filter((v) => v !== value)
    : [...selected.value, value]
  selected.value = next
  emit("toggle", value)
}

const handleCreate = () => {
  const trimmed = newItemLabel.value.trim()
  if (!trimmed) return
  emit("create", trimmed)
  newItemLabel.value = ""
}
</script>

<template>
  <tact-popover
    v-model:open="open"
    :side="props.side"
    :align="props.align"
    :width="props.width"
  >
    <template #trigger>
      <slot
        name="trigger"
        :selected-count="selected.length"
        :open="open"
      >
        <tact-button
          v-bind="groupAttrs"
          color="neutral"
          variant="outline"
          size="sm"
          class="max-w-full min-w-0"
        >
          <span class="truncate">{{ props.title ?? messages.common.select }}</span>
          <span
            v-if="selected.length > 0"
            class="text-fg-700 font-mono text-xs tabular-nums"
          >
            {{ selected.length }}
          </span>
        </tact-button>
      </slot>
    </template>

    <div
      v-if="props.title"
      class="text-fg-500 wrap-anywhere px-2 py-1 text-xs font-medium"
    >
      {{ props.title }}
    </div>

    <div
      v-if="props.searchable"
      class="px-1 pb-1.5"
    >
      <tact-input
        v-model="searchQuery"
        size="sm"
        clearable
        :placeholder="resolvedSearchPlaceholder"
      />
    </div>

    <div
      v-if="filteredOptions.length > 0"
      class="mt-0.5 max-h-52 space-y-0.5 overflow-y-auto"
    >
      <div
        v-for="opt in filteredOptions"
        :key="opt.value"
        class="hover:bg-surface-hover focus-within:bg-surface-hover flex min-w-0 items-center wrap-anywhere rounded-sm px-2 py-1.5 transition-colors"
      >
        <tact-checkbox
          class="w-full text-xs"
          :model-value="selectedSet.has(opt.value)"
          :label="opt.label"
          @update:model-value="() => handleToggle(opt.value)"
        />
      </div>
    </div>

    <p
      v-else-if="props.emptyText"
      class="text-fg-500 wrap-anywhere px-2 py-3 text-center text-xs"
    >
      {{ props.emptyText }}
    </p>

    <form
      v-if="props.creatable"
      class="border-border-200 mt-2 flex items-center gap-1.5 border-t pt-2"
      @submit.prevent="handleCreate"
    >
      <tact-input
        v-model="newItemLabel"
        size="sm"
        class="min-w-0 flex-1 text-xs"
        :placeholder="resolvedCreatePlaceholder"
      />
      <tact-button
        type="submit"
        color="primary"
        variant="soft"
        size="sm"
        icon
        :disabled="!newItemLabel.trim()"
        :aria-label="resolvedAddLabel"
      >
        <tact-icon
          :icon="Plus"
          :size="14"
        />
      </tact-button>
    </form>
  </tact-popover>
</template>
