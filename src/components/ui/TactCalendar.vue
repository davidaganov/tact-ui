<script setup lang="ts">
import { type DateValue, getLocalTimeZone, today } from "@internationalized/date"
import { computed, shallowRef, watch } from "vue"
import { DatePickerRoot } from "reka-ui"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { parseSafeDate } from "../../lib/datePicker"
import type { UiParts } from "../../types"
import TactDatePickerGrid from "./TactDatePickerGrid.vue"

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  locale?: string
  min?: string
  max?: string
  disabled?: boolean
  readonly?: boolean
  ui?: UiParts<"Calendar">
}>()
const model = defineModel<string>({ default: "" })
const { buttonAttrs } = useFormControl(model, { isRoot: true })
const { locale: kitLocale } = useUiKitConfig()
const part = useUiParts("Calendar", props)
const language = computed(() => props.locale ?? kitLocale.value.code)
const min = computed(() => parseSafeDate(props.min))
const max = computed(() => parseSafeDate(props.max))
const date = computed<DateValue | undefined>({
  get: () => parseSafeDate(model.value),
  set: (value) => {
    model.value = value?.toString() ?? ""
  }
})
const current = today(getLocalTimeZone())
const initial = computed(() => {
  const day = date.value ?? current
  if (min.value && day.compare(min.value) < 0) return min.value
  if (max.value && day.compare(max.value) > 0) return max.value
  return day
})
const placeholder = shallowRef<DateValue>(initial.value)
watch(initial, (value) => {
  placeholder.value = value
})
const todayDisabled = computed(() =>
  Boolean(
    props.disabled ||
    props.readonly ||
    (min.value && current.compare(min.value) < 0) ||
    (max.value && current.compare(max.value) > 0)
  )
)
const selectToday = () => {
  if (!todayDisabled.value) {
    date.value = current
    placeholder.value = current
  }
}
</script>
<template>
  <div
    v-bind="{ ...$attrs, ...buttonAttrs }"
    role="group"
    :class="
      part(
        'root',
        'w-[292px] min-w-0 max-w-full rounded-(--ui-card-radius) border border-border-200 bg-surface p-3 text-fg'
      )
    "
  >
    <date-picker-root
      v-model="date"
      v-model:placeholder="placeholder"
      granularity="day"
      weekday-format="short"
      :locale="language"
      :min-value="min"
      :max-value="max"
      :disabled="props.disabled"
      :readonly="props.readonly"
    >
      <tact-date-picker-grid
        v-model:placeholder="placeholder"
        open
        :class="part('grid')"
        :locale="language"
        :is-today-disabled="todayDisabled"
        @go-today="selectToday"
      />
    </date-picker-root>
  </div>
</template>
