<script setup lang="ts">
import { computed } from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import TactSelect from "./TactSelect.vue"

const props = withDefaults(
  defineProps<{ label: string; minYear?: number; maxYear?: number; disabled?: boolean }>(),
  { minYear: 2000, maxYear: 2100 }
)
const model = defineModel<string>({ default: "" })
const { locale } = useUiKitConfig()
const options = computed(() => {
  const years = Array.from(
    { length: Math.max(0, props.maxYear - props.minYear + 1) },
    (_, i) => props.minYear + i
  )
  const formatter = new Intl.DateTimeFormat(locale.value.code, {
    month: "long",
    year: "numeric",
    timeZone: "UTC"
  })
  return years.flatMap((year) =>
    Array.from({ length: 12 }, (_, month) => ({
      value: year + "-" + String(month + 1).padStart(2, "0"),
      label: formatter.format(new Date(Date.UTC(year, month, 1)))
    }))
  )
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
