<script setup lang="ts">
import { computed } from "vue"
import TactSelect from "./TactSelect.vue"

const props = withDefaults(
  defineProps<{ label: string; minYear?: number; maxYear?: number; disabled?: boolean }>(),
  { minYear: 2000, maxYear: 2100 }
)
const model = defineModel<string>({ default: "" })

const options = computed(() => {
  const years = Array.from(
    { length: Math.max(0, props.maxYear - props.minYear + 1) },
    (_, i) => props.minYear + i
  )
  return years.map((year) => ({ value: String(year), label: String(year) }))
})
</script>
<template>
  <tact-select
    v-model="model"
    searchable
    :label="props.label"
    :disabled="props.disabled"
    :options="options"
  />
</template>
