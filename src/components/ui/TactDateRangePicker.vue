<script setup lang="ts">
import { getLocalTimeZone } from "@internationalized/date"
import { computed, useTemplateRef, watch } from "vue"
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from "reka-ui"
import { useMediaQuery } from "@vueuse/core"
import { CalendarDays } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { formatCompactDateRange, parseSafeDate } from "../../lib/datePicker"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { UiParts } from "../../types"
import type { DateRangePreset } from "../../types"
import TactButton from "./TactButton.vue"
import TactDateRangeCalendar from "./TactDateRangeCalendar.vue"

const { components } = useUiKitConfig()
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"DateRangePicker">
    from: string
    to: string
    maxDays?: number
    minDate?: string
    maxDate?: string
    presets?: readonly DateRangePreset[]
    testId?: string
    side?: "top" | "right" | "bottom" | "left"
    align?: "start" | "center" | "end"
    locale?: string
    presetAnchor?: "start" | "end"
    triggerClass?: string
    contentClass?: string
    numberOfMonths?: number
    autoApply?: boolean
    closeOnSelect?: boolean
  }>(),
  {
    ui: undefined,
    maxDays: 366,
    minDate: undefined,
    maxDate: undefined,
    presets: undefined,
    testId: undefined,
    side: "bottom",
    align: undefined,
    locale: undefined,
    presetAnchor: "end",
    triggerClass: undefined,
    contentClass: undefined,
    numberOfMonths: undefined,
    autoApply: true,
    closeOnSelect: true
  }
)
const part = useUiParts("DateRangePicker", props)

const open = defineModel<boolean>("open", { default: false })

const emit = defineEmits<{
  (e: "update:from", value: string): void
  (e: "update:to", value: string): void
  (e: "apply", from: string, to: string): void
}>()

const dates = computed({
  get: () => ({ from: props.from, to: props.to }),
  set: (value) => {
    emit("update:from", value.from)
    emit("update:to", value.to)
  }
})
const { buttonAttrs } = useFormControl(dates)

const { locale: kitLocale, messages } = useUiKitConfig()
const isDesktop = useMediaQuery("(min-width: 768px)")
const calendarRef = useTemplateRef<InstanceType<typeof TactDateRangeCalendar>>("calendarRef")

const timeZone = getLocalTimeZone()
const resolvedLocale = computed(() => props.locale ?? kitLocale.value.code)
const visibleMonths = computed(() => props.numberOfMonths ?? (isDesktop.value ? 2 : 1))

const triggerLabel = computed(() => {
  const start = parseSafeDate(props.from)
  const end = parseSafeDate(props.to)
  if (!start || !end) return messages.value.dateRange.selectDate
  return formatCompactDateRange(start, end, resolvedLocale.value, timeZone)
})

const handleUpdateFrom = (value: string) => {
  emit("update:from", value)
}

const handleUpdateTo = (value: string) => {
  emit("update:to", value)
}

const handleSelectComplete = () => {
  if (props.closeOnSelect) {
    open.value = false
  }
}

const handleApply = (from: string, to: string) => {
  emit("apply", from, to)
}

watch(open, (isOpen) => {
  if (isOpen) {
    initFocusModality()
    calendarRef.value?.syncFromProps()
  }
})
</script>

<template>
  <popover-root v-model:open="open">
    <popover-trigger as-child>
      <tact-button
        v-bind="buttonAttrs"
        type="button"
        variant="soft"
        size="md"
        :class="
          part(
            'trigger',
            'max-w-full min-w-0 aria-invalid:border aria-invalid:border-danger sm:max-w-60',
            props.triggerClass
          )
        "
        :prepend-icon="CalendarDays"
        :data-testid="props.testId"
      >
        <span class="truncate">{{ triggerLabel }}</span>
      </tact-button>
    </popover-trigger>
    <popover-portal>
      <popover-content
        data-ui-panel="dropdown"
        position-strategy="fixed"
        :class="
          part(
            'content',
            'border-border-200 bg-surface shadow-4 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-(--ui-z-popover) max-h-[min(calc(100vh-2rem),var(--reka-popover-content-available-height,100vh))] overflow-y-auto rounded-(--ui-dropdown-radius) border duration-150',
            visibleMonths > 1
              ? 'w-[min(37rem,calc(100vw-2rem))]'
              : 'w-[min(21rem,calc(100vw-2rem))]',
            props.contentClass
          )
        "
        :side="props.side"
        :align="props.align ?? components.DateRangePicker?.align ?? 'center'"
        :side-offset="8"
        :collision-padding="16"
        :avoid-collisions="true"
        :data-testid="props.testId ? props.testId + '-calendar' : undefined"
        @close-auto-focus="preventPointerCloseAutoFocus"
      >
        <tact-date-range-calendar
          ref="calendarRef"
          :from="props.from"
          :to="props.to"
          :max-days="props.maxDays"
          :min-date="props.minDate"
          :max-date="props.maxDate"
          :presets="props.presets"
          :test-id="props.testId"
          :locale="resolvedLocale"
          :preset-anchor="props.presetAnchor"
          :number-of-months="visibleMonths"
          :auto-apply="props.autoApply"
          @update:from="handleUpdateFrom"
          @update:to="handleUpdateTo"
          @select-complete="handleSelectComplete"
          @apply="handleApply"
        />
      </popover-content>
    </popover-portal>
  </popover-root>
</template>
