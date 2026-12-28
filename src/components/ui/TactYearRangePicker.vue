<script setup lang="ts">
import { computed, useId } from "vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import TactYearPicker from "./TactYearPicker.vue"

const props = withDefaults(
  defineProps<{
    label: string
    startLabel?: string
    endLabel?: string
    minYear?: number
    maxYear?: number
    orderError?: string
    disabled?: boolean
  }>(),
  {
    startLabel: undefined,
    endLabel: undefined,
    minYear: 2000,
    maxYear: 2100,
    orderError: undefined,
    disabled: false
  }
)

const model = defineModel<{ start: string; end: string }>({
  default: () => ({ start: "", end: "" })
})

const { messages } = useUiKitConfig()

const errorId = useId()
const resolvedStartLabel = computed(() => props.startLabel ?? messages.value.common.min)
const resolvedEndLabel = computed(() => props.endLabel ?? messages.value.common.max)

const reversed = computed(() =>
  Boolean(
    model.value.start && model.value.end && Number(model.value.start) > Number(model.value.end)
  )
)

const { controlId, fieldAttrs } = useFormControl(model, {
  isInvalid: () => reversed.value && Boolean(props.orderError),
  isNamed: () => true
})

const links = computed(
  () =>
    [fieldAttrs.value["aria-describedby"], reversed.value && props.orderError ? errorId : undefined]
      .filter(Boolean)
      .join(" ") || undefined
)

const update = (key: "start" | "end", value: string) => {
  const next = { ...model.value, [key]: value }
  if (!props.orderError && next.start && next.end && Number(next.start) > Number(next.end)) {
    if (key === "start") next.end = value
    else next.start = value
  }
  model.value = next
}
</script>

<template>
  <fieldset
    tabindex="-1"
    :id="controlId"
    :disabled="props.disabled"
    :aria-invalid="reversed || fieldAttrs['aria-invalid'] === true || undefined"
    :aria-describedby="links"
    class="min-w-0"
  >
    <legend class="text-fg mb-2 text-sm font-medium">{{ props.label }}</legend>
    <div class="flex flex-wrap gap-2">
      <tact-year-picker
        :model-value="model.start"
        :label="resolvedStartLabel"
        :min-year="props.minYear"
        :max-year="props.maxYear"
        :disabled="props.disabled"
        @update:model-value="(value) => update('start', value)"
      />
      <tact-year-picker
        :model-value="model.end"
        :label="resolvedEndLabel"
        :min-year="props.minYear"
        :max-year="props.maxYear"
        :disabled="props.disabled"
        @update:model-value="(value) => update('end', value)"
      />
    </div>
    <p
      v-if="reversed && props.orderError"
      :id="errorId"
      role="alert"
      class="text-danger-ink mt-2 text-xs"
    >
      {{ props.orderError }}
    </p>
  </fieldset>
</template>
