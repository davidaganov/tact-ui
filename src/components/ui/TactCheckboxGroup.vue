<script setup lang="ts">
import { computed, provide } from "vue"
import { fieldKey, useFormControl } from "../../composables/useFormControl"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import TactCheckbox from "./TactCheckbox.vue"

const props = defineProps<{
  id?: string
  label?: string
  selectAllLabel?: string
  options: readonly { value: string; label: string; disabled?: boolean }[]
  disabled?: boolean
  ui?: UiParts<"CheckboxGroup">
}>()
const model = defineModel<string[]>({ default: () => [] })
const part = useUiParts("CheckboxGroup", props)
const { controlId, fieldAttrs } = useFormControl(model, () => props.id)
// The array is the field value. Child checkboxes must not register individually.
provide(fieldKey, null)
const enabled = computed(() =>
  props.options.filter((option) => !option.disabled).map((option) => option.value)
)
const selected = computed(() => new Set(model.value))
const count = computed(() => enabled.value.filter((value) => selected.value.has(value)).length)
const all = computed(() => count.value > 0 && count.value === enabled.value.length)
const update = (values: string[], checked: boolean) => {
  const next = new Set(model.value)
  for (const value of values) {
    if (checked) next.add(value)
    else next.delete(value)
  }
  model.value = [...next]
}
const toggleAll = (checked: boolean) => update(enabled.value, checked)
</script>
<template>
  <fieldset
    v-bind="fieldAttrs"
    tabindex="-1"
    :id="controlId"
    :disabled="props.disabled"
    :class="part('root', 'flex min-w-0 flex-col gap-2')"
  >
    <legend
      v-if="props.label"
      class="mb-2 text-sm font-medium text-fg"
    >
      {{ props.label }}
    </legend>
    <tact-checkbox
      v-if="props.selectAllLabel"
      :label="props.selectAllLabel"
      :model-value="all"
      :indeterminate="count > 0 && !all"
      :disabled="props.disabled || !enabled.length"
      @update:model-value="toggleAll"
    />
    <tact-checkbox
      v-for="option in props.options"
      :key="option.value"
      :label="option.label"
      :model-value="selected.has(option.value)"
      :disabled="props.disabled || option.disabled"
      :class="part('option')"
      @update:model-value="(checked) => update([option.value], checked)"
    />
  </fieldset>
</template>
