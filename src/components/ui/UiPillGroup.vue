<script setup lang="ts">
import { computed } from "vue"
import { cn } from "../../lib/cn"
import type { PillGroupOption, PillGroupVariant } from "../../types"

const props = withDefaults(
  defineProps<{
    modelValue?: string
    options: PillGroupOption[]
    variant?: PillGroupVariant
    selectedValues?: readonly string[]
    disabledValues?: readonly string[]
    mutedValues?: readonly string[]
  }>(),
  {
    modelValue: "",
    variant: "filter",
    selectedValues: undefined,
    disabledValues: () => [],
    mutedValues: () => []
  }
)

const emit = defineEmits<{
  (e: "update:modelValue", value: string): void
  (e: "toggle", value: string): void
}>()

const isMulti = computed(() => props.selectedValues !== undefined)
const selectedSet = computed(() => new Set(props.selectedValues ?? []))
const disabledSet = computed(() => new Set(props.disabledValues))
const mutedSet = computed(() => new Set(props.mutedValues))

const isSelected = (value: string) => {
  if (isMulti.value) return selectedSet.value.has(value)
  return props.modelValue === value
}

const handleSelect = (value: string) => {
  if (disabledSet.value.has(value)) return
  if (isMulti.value) {
    emit("toggle", value)
    return
  }
  emit("update:modelValue", value)
}

const optionClass = (value: string) => {
  if (disabledSet.value.has(value)) {
    return "cursor-not-allowed border-border-200 bg-surface-50 text-fg-300"
  }

  if (isSelected(value)) {
    return props.variant === "editor"
      ? "border-primary bg-primary text-(--ui-primary-on)"
      : "border-primary-300 bg-primary-100 text-primary-500"
  }

  if (mutedSet.value.has(value)) {
    return "border-dashed border-border-300 bg-surface-50 text-fg-500"
  }

  return isMulti.value
    ? "border-dashed border-border-300 bg-surface text-fg-500 hover:border-primary-300 hover:text-fg"
    : "border-border-200 bg-surface text-fg-500 hover:border-border-300 hover:text-fg"
}
</script>

<template>
  <div class="flex flex-wrap items-center gap-1.5">
    <div
      v-for="option in props.options"
      :key="option.value"
      :class="
        cn(
          'inline-flex items-center overflow-hidden rounded-full border text-[11px] font-semibold transition-colors',
          props.variant === 'editor' && 'tracking-wide uppercase',
          optionClass(option.value)
        )
      "
    >
      <button
        type="button"
        class="inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1 transition-colors"
        :disabled="disabledSet.has(option.value)"
        :aria-pressed="isSelected(option.value)"
        @click="() => handleSelect(option.value)"
      >
        <slot
          name="prefix"
          :option="option"
          :selected="isSelected(option.value)"
        />
        {{ option.label }}
      </button>
      <slot
        name="suffix"
        :option="option"
        :selected="isSelected(option.value)"
      />
    </div>
  </div>
</template>
