<script setup lang="ts">
import { computed } from "vue"
import { TimeFieldInput, TimeFieldRoot, type TimeValue } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { formatTime, parseSafeTime } from "../../lib/timePicker"
import type { InputSize, UiParts } from "../../types"

const props = defineProps<{
  id?: string
  label: string
  invalid?: boolean
  min?: string
  max?: string
  locale?: string
  size?: InputSize
  disabled?: boolean
  readonly?: boolean
  ui?: UiParts<"TimeField">
}>()
const model = defineModel<string>({ default: "" })
const part = useUiParts("TimeField", props)
const { locale: kitLocale } = useUiKitConfig()
const { controlId, labelId, fieldAttrs } = useFormControl(model, {
  id: () => props.id,
  isNamed: () => Boolean(props.label)
})
const value = computed(() => parseSafeTime(model.value))
const min = computed(() => parseSafeTime(props.min))
const max = computed(() => parseSafeTime(props.max))
const update = (next: TimeValue | undefined) => {
  model.value = next ? formatTime(next.hour, next.minute) : ""
}
</script>
<template>
  <time-field-root
    v-slot="{ segments }"
    :id="controlId"
    :aria-label="props.label"
    :aria-labelledby="labelId"
    :model-value="value"
    :min-value="min"
    :max-value="max"
    :disabled="props.disabled"
    :readonly="props.readonly"
    :locale="props.locale ?? kitLocale.code"
    granularity="minute"
    :hour-cycle="24"
    :class="
      part(
        'root',
        'flex min-w-0 items-center rounded-(--ui-input-radius) border border-border-200 bg-surface text-sm ios-field-text text-fg select-none focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30 has-aria-invalid:border-danger has-aria-invalid:bg-danger-light',
        props.size === 'sm'
          ? 'h-(--ui-control-h-sm) px-(--ui-control-px-sm)'
          : props.size === 'lg'
            ? 'h-(--ui-control-h-lg) px-(--ui-control-px-lg)'
            : 'h-(--ui-control-h-md) px-(--ui-control-px-md)',
        props.disabled && 'cursor-not-allowed text-fg-500'
      )
    "
    @update:model-value="update"
  >
    <time-field-input
      v-for="item in segments"
      :key="item.part"
      :part="item.part"
      v-bind="
        item.part === 'literal'
          ? {}
          : { ...fieldAttrs, ...(props.invalid && { 'aria-invalid': true }) }
      "
      :class="
        part(
          'segment',
          'rounded-xs px-0.5 tabular-nums focus-visible:bg-primary-50 focus-visible:ring-2 focus-visible:ring-primary outline-none',
          item.part === 'literal' && 'text-fg-500'
        )
      "
    >
      {{ item.value }}
    </time-field-input>
  </time-field-root>
</template>
