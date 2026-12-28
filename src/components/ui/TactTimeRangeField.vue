<script setup lang="ts">
import { computed, useId } from "vue"
import { useFormControl } from "../../composables/useFormControl"
import TactTimeField from "./TactTimeField.vue"

const props = defineProps<{
  label: string
  startLabel: string
  endLabel: string
  orderError: string
  disabled?: boolean
  allowOvernight?: boolean
}>()
const model = defineModel<{ start: string; end: string }>({
  default: () => ({ start: "", end: "" })
})
const id = useId()
const reversed = computed(() =>
  Boolean(
    !props.allowOvernight &&
    model.value.start &&
    model.value.end &&
    model.value.start > model.value.end
  )
)
const { controlId, fieldAttrs } = useFormControl(model, {
  isInvalid: () => reversed.value,
  isNamed: () => true
})
const links = computed(
  () =>
    [fieldAttrs.value["aria-describedby"], reversed.value ? id : undefined]
      .filter(Boolean)
      .join(" ") || undefined
)
const update = (key: "start" | "end", value: string) => {
  model.value = { ...model.value, [key]: value }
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
    <legend class="mb-2 text-sm font-medium text-fg">{{ props.label }}</legend>
    <div class="flex flex-wrap gap-2">
      <tact-time-field
        :model-value="model.start"
        :label="props.startLabel"
        :disabled="props.disabled"
        :aria-describedby="links"
        :invalid="reversed"
        @update:model-value="(value) => update('start', value)"
      />
      <tact-time-field
        :model-value="model.end"
        :label="props.endLabel"
        :disabled="props.disabled"
        :aria-describedby="links"
        :invalid="reversed"
        @update:model-value="(value) => update('end', value)"
      />
    </div>
    <p
      v-if="reversed"
      :id="id"
      role="alert"
      class="mt-2 text-xs text-danger-ink"
    >
      {{ props.orderError }}
    </p>
  </fieldset>
</template>
