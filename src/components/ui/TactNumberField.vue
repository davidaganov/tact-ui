<script setup lang="ts">
import { computed, type HTMLAttributes } from "vue"
import {
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldRoot
} from "reka-ui"
import { Minus, Plus } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiParts } from "../../composables/useUiParts"
import type { InputSize, UiParts } from "../../types"

defineOptions({ inheritAttrs: false })
const props = withDefaults(
  defineProps<{
    id?: string
    name?: string
    min?: number
    max?: number
    step?: number
    locale?: string
    formatOptions?: Intl.NumberFormatOptions
    size?: InputSize
    disabled?: boolean
    readonly?: boolean
    class?: HTMLAttributes["class"]
    ui?: UiParts<"NumberField">
  }>(),
  {
    size: "md",
    step: 1,
    id: undefined,
    name: undefined,
    min: undefined,
    max: undefined,
    locale: undefined,
    formatOptions: undefined,
    class: undefined,
    ui: undefined
  }
)
const model = defineModel<number | null>({ default: null })
const part = useUiParts("NumberField", props)
const { controlId, fieldAttrs } = useFormControl(model, { id: () => props.id })
const height = computed(
  () =>
    ({
      sm: "h-(--ui-control-h-sm)",
      md: "h-(--ui-control-h-md)",
      lg: "h-(--ui-control-h-lg)"
    })[props.size]
)
const button = computed(() =>
  part(
    "button",
    "inline-flex h-full aspect-square shrink-0 items-center justify-center text-fg-700 cursor-pointer hover:bg-primary-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50"
  )
)
const handleChange = (value: number | null | undefined) => {
  model.value = value != null && Number.isFinite(value) ? value : null
}
</script>
<template>
  <number-field-root
    :id="controlId"
    :name="props.name"
    :model-value="model"
    :min="props.min"
    :max="props.max"
    :step="props.step"
    :locale="props.locale"
    :format-options="props.formatOptions"
    :disabled="props.disabled"
    :readonly="props.readonly"
    disable-wheel-change
    :class="
      part(
        'root',
        'flex min-w-0 items-center overflow-hidden rounded-(--ui-input-radius) border border-border-200 bg-surface focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 has-aria-invalid:border-danger has-aria-invalid:bg-danger-light',
        height,
        props.class
      )
    "
    @update:model-value="handleChange"
  >
    <number-field-decrement :class="button">
      <minus
        aria-hidden="true"
        :size="16"
      />
    </number-field-decrement>
    <number-field-input
      v-bind="{ ...$attrs, ...fieldAttrs }"
      :class="
        part(
          'input',
          'min-w-0 flex-1 bg-transparent text-center text-sm ios-field-text tabular-nums text-fg outline-none disabled:cursor-not-allowed disabled:opacity-50'
        )
      "
    />
    <number-field-increment :class="button">
      <plus
        aria-hidden="true"
        :size="16"
      />
    </number-field-increment>
  </number-field-root>
</template>
