<script setup lang="ts">
import { computed, ref } from "vue"
import { useFormControl } from "../../composables/useFormControl"
import { navigateButtonGroup } from "../../lib/buttonGroup"
import { cn } from "../../lib/cn"
import type { PillGroupOption, PillGroupVariant } from "../../types"

defineOptions({ inheritAttrs: false })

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
  (e: "update:selectedValues", values: string[]): void
  (e: "toggle", value: string): void
}>()

const isMulti = computed(() => props.selectedValues !== undefined)
const selectedSet = computed(() => new Set(props.selectedValues ?? []))
const disabledSet = computed(() => new Set(props.disabledValues))
const mutedSet = computed(() => new Set(props.mutedValues))

const model = computed<string | readonly string[]>({
  get: () => props.selectedValues ?? props.modelValue,
  set: (value) => {
    if (typeof value === "string") emit("update:modelValue", value)
    else emit("update:selectedValues", [...value])
  }
})
const { groupAttrs } = useFormControl(model, { isRoot: true })

const isSelected = (value: string) => {
  if (isMulti.value) return selectedSet.value.has(value)
  return props.modelValue === value
}

const handleSelect = (value: string) => {
  if (disabledSet.value.has(value)) return
  if (isMulti.value) {
    const next = new Set(selectedSet.value)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    emit("update:selectedValues", [...next])
    emit("toggle", value)
    return
  }
  emit("update:modelValue", value)
}

const current = ref<string>()
const enabled = computed(() =>
  props.options.filter((option) => !disabledSet.value.has(option.value))
)
const tabStop = computed(
  () =>
    enabled.value.find((option) => option.value === current.value)?.value ??
    enabled.value.find((option) => isSelected(option.value))?.value ??
    enabled.value[0]?.value
)
const optionClass = (value: string) => {
  if (disabledSet.value.has(value)) {
    return "cursor-not-allowed border-border-200 bg-surface-50 text-fg-500"
  }

  if (isSelected(value)) {
    if (props.variant === "editor") {
      return "border-primary bg-primary text-(--ui-primary-on)"
    }
    if (props.variant === "soft") {
      return "border-(--ui-primary)/40 bg-(--ui-primary)/15 text-fg"
    }
    return "border-(--ui-primary-300) bg-(--ui-primary-100) text-fg"
  }

  if (mutedSet.value.has(value)) {
    return "border-dashed border-border-300 bg-surface-50 text-fg-500"
  }

  if (props.variant === "soft") {
    return "border-transparent bg-surface-100 text-fg-500 hover:bg-surface-200 hover:text-fg"
  }

  return "border-border-200 bg-surface text-fg-500 hover:border-border-300 hover:text-fg"
}
</script>

<template>
  <div
    v-bind="{ ...$attrs, ...groupAttrs }"
    role="group"
    class="flex flex-wrap items-center gap-1.5"
    @keydown="navigateButtonGroup"
  >
    <slot name="leading" />
    <div
      v-for="option in props.options"
      :key="option.value"
      :class="
        cn(
          'inline-flex min-w-0 max-w-full items-center overflow-hidden rounded-(--ui-radius-control) border text-xs font-semibold transition-colors',
          props.variant === 'editor' && 'tracking-wide uppercase',
          optionClass(option.value)
        )
      "
    >
      <button
        type="button"
        data-group-item
        :tabindex="tabStop === option.value ? 0 : -1"
        @focus="current = option.value"
        class="inline-flex min-w-0 cursor-pointer items-center gap-1.5 px-(--ui-control-px-sm) min-h-(--ui-control-h-xs) rounded-(--ui-radius-control) transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:cursor-not-allowed"
        :disabled="disabledSet.has(option.value)"
        :aria-pressed="isSelected(option.value)"
        @click="() => handleSelect(option.value)"
      >
        <slot
          name="prefix"
          :option="option"
          :selected="isSelected(option.value)"
        />
        <span class="truncate">{{ option.label }}</span>
      </button>
      <slot
        name="suffix"
        :option="option"
        :selected="isSelected(option.value)"
      />
    </div>
    <slot name="trailing" />
  </div>
</template>
