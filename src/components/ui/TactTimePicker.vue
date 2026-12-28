<script setup lang="ts">
import { computed, type HTMLAttributes, useId } from "vue"
import {
  PopoverAnchor,
  PopoverRoot,
  PopoverTrigger,
  TimeFieldInput,
  TimeFieldRoot,
  type TimeValue
} from "reka-ui"
import { Clock } from "@lucide/vue"
import { useFieldError } from "../../composables/useFieldError"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import {
  findAvailableHour,
  findAvailableMinute,
  formatTime,
  isTimeOptionDisabled,
  parseSafeTime
} from "../../lib/timePicker"
import type { UiParts } from "../../types"
import type { DatePickerSize } from "../../types"
import TactIcon from "./TactIcon.vue"
import TactTimePickerDropdown from "./TactTimePickerDropdown.vue"

const MINUTES_IN_HOUR = 60

const { components } = useUiKitConfig()
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"TimePicker">
    id?: string
    label?: string
    min?: string
    max?: string
    disabled?: boolean
    readonly?: boolean
    error?: string
    invalid?: boolean
    size?: DatePickerSize
    minuteStep?: number
    title?: string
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
    invalid: false,
    size: undefined,
    minuteStep: 5,
    title: undefined,
    locale: undefined,
    class: undefined
  }
)
const part = useUiParts("TimePicker", props)
const fieldSize = computed(() => props.size ?? components.value.TimePicker?.size ?? "md")

const model = defineModel<string>({ default: "" })

const generatedId = useId()
const { locale: kitLocale, messages } = useUiKitConfig()

const open = defineModel<boolean>("open", { default: false })

const resolvedLocale = computed(() => props.locale ?? kitLocale.value.code)
const minTimeValue = computed(() => parseSafeTime(props.min))
const maxTimeValue = computed(() => parseSafeTime(props.max))
const timeValue = computed(() => parseSafeTime(model.value))
const selectedHour = computed(() => timeValue.value?.hour ?? null)
const selectedMinute = computed(() => timeValue.value?.minute ?? null)

const minuteOptions = computed(() => {
  const step = Math.max(1, props.minuteStep)
  const items: number[] = []
  for (let m = 0; m < MINUTES_IN_HOUR; m += step) {
    items.push(m)
  }
  return items
})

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
const hasError = computed(() => isInvalid.value || props.invalid)
const isInteractive = computed(() => !props.disabled && !props.readonly)

const triggerBoxClasses = computed(() =>
  cn(
    "group flex w-full items-center justify-between gap-2 rounded-(--ui-input-radius) border bg-surface transition-[border-color,box-shadow] duration-fast",
    fieldSize.value === "sm"
      ? "h-(--ui-input-height-sm) px-2.5"
      : fieldSize.value === "lg"
        ? "h-(--ui-input-height-lg) px-3"
        : "h-(--ui-input-height-md) px-3",
    props.disabled
      ? "cursor-not-allowed border-border-200 opacity-50"
      : hasError.value
        ? "border-danger bg-danger-light focus-within:border-danger focus-within:ring-2 focus-within:ring-danger/20"
        : "border-border-200 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
  )
)

const handleTimeFieldUpdate = (value: TimeValue | undefined) => {
  if (!value) {
    model.value = ""
    return
  }
  model.value = formatTime(value.hour, value.minute)
}

const handleSelectHour = (hour: number) => {
  const minute = findAvailableMinute(
    hour,
    minuteOptions.value,
    selectedMinute.value,
    minTimeValue.value,
    maxTimeValue.value
  )
  if (minute === undefined) return
  model.value = formatTime(hour, minute)
}

const handleSelectMinute = (minute: number) => {
  const hour =
    selectedHour.value ?? findAvailableHour(minute, minTimeValue.value, maxTimeValue.value)
  if (hour === undefined) return
  if (isTimeOptionDisabled(hour, minute, minTimeValue.value, maxTimeValue.value)) return
  model.value = formatTime(hour, minute)
  open.value = false
}
</script>

<template>
  <div
    :class="part('root', 'flex flex-col gap-1.5', props.class)"
    :title="props.title"
  >
    <label
      v-if="props.label"
      :id="labelId"
      :class="part('label', 'text-body-sm text-fg-500 leading-none font-semibold')"
      :for="resolvedId"
    >
      {{ props.label }}
    </label>

    <popover-root v-model:open="open">
      <popover-anchor as-child>
        <div :class="part('trigger', triggerBoxClasses)">
          <time-field-root
            :id="resolvedId"
            v-slot="{ segments }"
            :aria-labelledby="labelId"
            class="text-fg ios-field-text flex min-w-0 flex-1 items-center text-sm select-none"
            granularity="minute"
            :model-value="timeValue"
            :hour-cycle="24"
            :min-value="minTimeValue"
            :max-value="maxTimeValue"
            :locale="resolvedLocale"
            :disabled="props.disabled"
            :readonly="props.readonly"
            @update:model-value="handleTimeFieldUpdate"
          >
            <template
              v-for="item in segments"
              :key="item.part"
            >
              <time-field-input
                v-if="item.part === 'literal'"
                class="text-fg-400 px-px"
                :part="item.part"
              >
                {{ item.value }}
              </time-field-input>
              <time-field-input
                v-else
                v-bind="{
                  ...fieldAttrs,
                  ...(props.invalid && { 'aria-invalid': true }),
                  ...errorAttrs
                }"
                class="focus:bg-primary-50 focus:text-fg rounded-xs px-0.5 tabular-nums outline-none"
                :part="item.part"
              >
                {{ item.value }}
              </time-field-input>
            </template>
          </time-field-root>

          <popover-trigger
            as-child
            :disabled="!isInteractive"
          >
            <button
              type="button"
              class="bg-surface-100 text-fg-500 flex size-6 shrink-0 items-center justify-center rounded-xs transition-colors"
              :class="
                isInteractive
                  ? 'hover:bg-primary-50 hover:text-primary cursor-pointer'
                  : 'cursor-not-allowed opacity-60'
              "
              :disabled="!isInteractive"
              :aria-label="props.label || props.title || messages.common.select"
            >
              <tact-icon
                :icon="Clock"
                :size="fieldSize === 'sm' ? 14 : 16"
              />
            </button>
          </popover-trigger>
        </div>
      </popover-anchor>

      <tact-time-picker-dropdown
        :open="open"
        :hours-selected="selectedHour"
        :minute-selected="selectedMinute"
        :minute-options="minuteOptions"
        :min-time="minTimeValue"
        :max-time="maxTimeValue"
        @select-hour="handleSelectHour"
        @select-minute="handleSelectMinute"
      />
    </popover-root>

    <p
      v-if="props.error"
      :id="errorId"
      :class="part('error', 'text-danger-ink text-xs leading-snug')"
    >
      {{ props.error }}
    </p>
  </div>
</template>
