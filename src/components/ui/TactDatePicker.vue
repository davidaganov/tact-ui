<script setup lang="ts">
import { today as calendarToday, type DateValue, getLocalTimeZone } from "@internationalized/date"
import { computed, type HTMLAttributes, ref, shallowRef, useId, watch } from "vue"
import {
  DatePickerAnchor,
  DatePickerContent,
  DatePickerField,
  DatePickerInput,
  DatePickerRoot,
  DatePickerTrigger
} from "reka-ui"
import { Calendar } from "@lucide/vue"
import { useFieldError } from "../../composables/useFieldError"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import { parseSafeDate } from "../../lib/datePicker"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { UiParts } from "../../types"
import type { DatePickerSize } from "../../types"
import TactDatePickerGrid from "./TactDatePickerGrid.vue"
import TactIcon from "./TactIcon.vue"

const { components } = useUiKitConfig()
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"DatePicker">
    id?: string
    label?: string
    min?: string
    max?: string
    disabled?: boolean
    readonly?: boolean
    error?: string
    size?: DatePickerSize
    locale?: string
    class?: HTMLAttributes["class"]
  }>(),
  {
    ui: undefined,
    id: undefined,
    label: undefined,
    min: undefined,
    max: undefined,
    disabled: false,
    readonly: false,
    error: undefined,
    size: undefined,
    locale: undefined,
    class: undefined
  }
)
const part = useUiParts("DatePicker", props)
const fieldSize = computed(() => props.size ?? components.value.DatePicker?.size ?? "md")

const model = defineModel<string>({ default: "" })

const generatedId = useId()
const { locale: kitLocale, messages } = useUiKitConfig()
const timeZone = getLocalTimeZone()

const open = ref(false)

const resolvedLocale = computed(() => props.locale ?? kitLocale.value.code)
const minDateValue = computed(() => parseSafeDate(props.min))
const maxDateValue = computed(() => parseSafeDate(props.max))
const currentToday = computed(() => calendarToday(timeZone))

const dateValue = computed<DateValue | undefined>({
  get: () => parseSafeDate(model.value),
  set: (value) => {
    model.value = value ? value.toString() : ""
  }
})

const openDate = computed(() => {
  if (maxDateValue.value && currentToday.value.compare(maxDateValue.value) > 0)
    return maxDateValue.value
  if (minDateValue.value && currentToday.value.compare(minDateValue.value) < 0)
    return minDateValue.value
  return currentToday.value
})
const placeholderDate = shallowRef<DateValue>(parseSafeDate(model.value) ?? openDate.value)

const { controlId, labelId, fieldAttrs } = useFormControl(model, {
  id: () => props.id,
  labelId: () => (props.label ? `${generatedId}-label` : undefined)
})
const resolvedId = computed(() => controlId.value ?? generatedId)
const { errorId, errorAttrs, isInvalid } = useFieldError(
  resolvedId,
  () => props.error,
  () => fieldAttrs.value["aria-describedby"]
)
const hasError = computed(() => Boolean(props.error))
const isInteractive = computed(() => !props.disabled && !props.readonly)

const triggerBoxClasses = computed(() =>
  cn(
    "group flex w-full items-center justify-between gap-2 rounded-(--ui-input-radius) border bg-surface px-3 transition-[border-color,box-shadow] duration-fast",
    fieldSize.value === "sm"
      ? "h-(--ui-input-height-sm)"
      : fieldSize.value === "lg"
        ? "h-(--ui-input-height-lg) px-3"
        : "h-(--ui-input-height-md)",
    props.disabled
      ? "cursor-not-allowed border-border-200 opacity-50"
      : isInvalid.value
        ? "border-danger bg-danger-light focus-within:border-danger focus-within:ring-2 focus-within:ring-danger/20"
        : "border-border-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
  )
)

const isTodayDisabled = computed(() => {
  if (minDateValue.value && currentToday.value.compare(minDateValue.value) < 0) return true
  if (maxDateValue.value && currentToday.value.compare(maxDateValue.value) > 0) return true
  return false
})

const handleGoToToday = () => {
  if (isTodayDisabled.value) return
  dateValue.value = currentToday.value
  placeholderDate.value = currentToday.value
  open.value = false
}

watch(open, (isOpen) => {
  if (isOpen) {
    initFocusModality()
    placeholderDate.value = parseSafeDate(model.value) ?? openDate.value
  }
})
</script>

<template>
  <div :class="part('root', 'flex flex-col gap-1.5', props.class)">
    <label
      v-if="props.label"
      :id="labelId"
      :class="part('label', 'text-body-sm text-fg-500 leading-none font-semibold')"
      :for="resolvedId"
    >
      {{ props.label }}
    </label>

    <date-picker-root
      :id="resolvedId"
      v-model="dateValue"
      v-model:placeholder="placeholderDate"
      v-model:open="open"
      granularity="day"
      weekday-format="short"
      :locale="resolvedLocale"
      :min-value="minDateValue"
      :max-value="maxDateValue"
      :disabled="props.disabled"
      :readonly="props.readonly"
    >
      <date-picker-anchor as-child>
        <div :class="part('trigger', triggerBoxClasses)">
          <date-picker-field
            v-slot="{ segments }"
            :aria-labelledby="labelId"
            class="text-fg ios-field-text flex min-w-0 flex-1 items-center text-sm select-none"
          >
            <template
              v-for="segment in segments"
              :key="segment.part"
            >
              <date-picker-input
                v-if="segment.part === 'literal'"
                class="text-fg-400 px-0.5"
                :part="segment.part"
              >
                {{ segment.value }}
              </date-picker-input>
              <date-picker-input
                v-else
                v-bind="{ ...fieldAttrs, ...errorAttrs }"
                class="focus:bg-primary-50 focus:text-fg rounded-xs px-0.5 tabular-nums outline-none"
                :part="segment.part"
              >
                {{ segment.value }}
              </date-picker-input>
            </template>
          </date-picker-field>

          <date-picker-trigger
            as-child
            :disabled="!isInteractive"
          >
            <button
              type="button"
              class="text-fg-500 flex size-(--ui-control-h-xs) shrink-0 items-center justify-center rounded-xs transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none"
              :class="
                isInteractive
                  ? 'hover:bg-surface-100 hover:text-fg cursor-pointer'
                  : 'cursor-not-allowed opacity-60'
              "
              :disabled="!isInteractive"
              :aria-label="props.label || messages.dateRange.selectDate"
            >
              <tact-icon
                :icon="Calendar"
                :size="fieldSize === 'sm' ? 14 : 16"
              />
            </button>
          </date-picker-trigger>
        </div>
      </date-picker-anchor>

      <date-picker-content
        data-ui-panel="dropdown"
        position-strategy="fixed"
        side="bottom"
        align="start"
        :class="
          part(
            'content',
            'border-border-200 bg-surface shadow-2 z-(--ui-z-popover) w-80 max-w-(--reka-popover-content-available-width) max-h-(--reka-popover-content-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-3'
          )
        "
        :side-offset="6"
        :collision-padding="16"
        :avoid-collisions="true"
        @close-auto-focus="preventPointerCloseAutoFocus"
      >
        <tact-date-picker-grid
          v-model:placeholder="placeholderDate"
          :open="open"
          :is-today-disabled="isTodayDisabled"
          :locale="resolvedLocale"
          @go-today="handleGoToToday"
        />
      </date-picker-content>
    </date-picker-root>

    <p
      v-if="hasError"
      :id="errorId"
      :class="part('error', 'text-danger-ink text-xs leading-snug')"
    >
      {{ props.error }}
    </p>
  </div>
</template>
