<script setup lang="ts">
import {
  type CalendarDate,
  today as calendarToday,
  type DateValue,
  minDate as earliestOf,
  getLocalTimeZone,
  maxDate as latestOf,
  startOfMonth
} from "@internationalized/date"
import { computed, getCurrentInstance, onMounted, ref, type Ref, shallowRef, watch } from "vue"
import {
  type DateRange,
  RangeCalendarCell,
  RangeCalendarCellTrigger,
  RangeCalendarGrid,
  RangeCalendarGridBody,
  RangeCalendarGridHead,
  RangeCalendarGridRow,
  RangeCalendarHeadCell,
  RangeCalendarNext,
  RangeCalendarPrev,
  RangeCalendarRoot
} from "reka-ui"
import { useMediaQuery } from "@vueuse/core"
import { ChevronLeft, ChevronRight } from "@lucide/vue"
import { isHydrating } from "../../composables/isHydrating"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import {
  formatCompactDateRange,
  formatMonthHeading,
  isMonthInView,
  isPresetRangeActive,
  parseSafeDate,
  resolvePresetRange
} from "../../lib/datePicker"
import {
  dateRangeConnectorClass,
  dateRangeDayButtonClass,
  normalizeDateRangeBounds
} from "../../lib/dateRangeCalendar"
import type { DateRangePreset } from "../../types"
import TactDateRangeFooter from "./TactDateRangeFooter.vue"
import TactIcon from "./TactIcon.vue"

const props = withDefaults(
  defineProps<{
    from: string
    to: string
    maxDays?: number
    minDate?: string
    maxDate?: string
    presets?: readonly DateRangePreset[]
    testId?: string
    locale?: string
    presetAnchor?: "start" | "end"
    numberOfMonths?: number
    autoApply?: boolean
  }>(),
  {
    maxDays: 366,
    minDate: undefined,
    maxDate: undefined,
    presets: undefined,
    testId: undefined,
    locale: undefined,
    presetAnchor: "end",
    numberOfMonths: undefined,
    autoApply: true
  }
)

const emit = defineEmits<{
  (e: "update:from", value: string): void
  (e: "update:to", value: string): void
  (e: "apply", from: string, to: string): void
  (e: "select-complete", from: string, to: string): void
}>()

const { locale: kitLocale, messages } = useUiKitConfig()
// The server renders one month. Hydration has to start from the same markup, then the query applies.
const isDesktop = useMediaQuery("(min-width: 768px)", { ssrWidth: isHydrating() ? 0 : undefined })

const timeZone = getLocalTimeZone()
// The server may be in another time zone. Hydration takes its date from the markup, because Vue does
// not correct wrong attributes in production, and then the local date applies.
const serverToday = isHydrating()
  ? parseSafeDate((getCurrentInstance()?.vnode.el as HTMLElement | null)?.dataset?.currentDate)
  : undefined
const todayDate = shallowRef<CalendarDate>(serverToday ?? calendarToday(timeZone))
const isToday = (day: DateValue) => day.compare(todayDate.value) === 0
const resolvedLocale = computed(() => props.locale ?? kitLocale.value.code)
const visibleMonths = computed(() => props.numberOfMonths ?? (isDesktop.value ? 2 : 1))

const maxValue = computed(() => parseSafeDate(props.maxDate) ?? todayDate.value)
const minValue = computed(() => {
  return parseSafeDate(props.minDate) ?? maxValue.value.subtract({ days: props.maxDays - 1 })
})

const rangeFromProps = (): DateRange => ({
  start: parseSafeDate(props.from),
  end: parseSafeDate(props.to)
})

/** The month to open without a value: the current one or the nearest that can be chosen */
const defaultMonth = (): DateValue => {
  const nearest = latestOf(earliestOf(todayDate.value, maxValue.value)!, minValue.value)!
  const nextMonth = startOfMonth(nearest).add({ months: 1 })
  if (nextMonth.compare(maxValue.value) <= 0) return nearest
  // Nothing to choose later, so this month goes last
  return latestOf(nearest.subtract({ months: visibleMonths.value - 1 }), minValue.value)!
}

const draft = ref(rangeFromProps()) as Ref<DateRange>
const placeholder = ref((parseSafeDate(props.from) ?? defaultMonth()).copy()) as Ref<DateValue>
let suppressPlaceholderSync = false

const resolvedPresets = computed<readonly DateRangePreset[]>(() => {
  if (props.presets) return props.presets
  return [
    { key: "1d", days: 1, label: messages.value.dateRange.preset1Day },
    { key: "3d", days: 3, label: messages.value.dateRange.preset3Days },
    { key: "1w", days: 7, label: messages.value.dateRange.preset1Week },
    { key: "1m", days: 30, label: messages.value.dateRange.preset1Month }
  ]
})

const draftRangeLabel = computed(() => {
  const start = draft.value.start
  const end = draft.value.end
  if (!start || !end) return ""
  return formatCompactDateRange(start, end, resolvedLocale.value, timeZone)
})

const commitRange = (start: DateValue, end: DateValue, isManualSelection: boolean) => {
  const { from, to } = normalizeDateRangeBounds(start, end)
  emit("update:from", from)
  emit("update:to", to)
  if (isManualSelection) {
    emit("select-complete", from, to)
  }
  emit("apply", from, to)
}

const handleRangeUpdate = (nextRange: DateRange) => {
  draft.value = nextRange
  if (!props.autoApply || !nextRange.start || !nextRange.end) return
  commitRange(nextRange.start, nextRange.end, true)
}

const handlePlaceholderUpdate = (next: DateValue) => {
  if (suppressPlaceholderSync) {
    suppressPlaceholderSync = false
    if (isMonthInView(next, placeholder.value, visibleMonths.value)) return
  }
  placeholder.value = next.copy()
}

const handleCellClickCapture = (event: MouseEvent, day: DateValue, month: DateValue) => {
  if (day.month !== month.month) return
  if (day.compare(minValue.value) < 0 || day.compare(maxValue.value) > 0) return

  if (isMonthInView(day, placeholder.value, visibleMonths.value)) {
    suppressPlaceholderSync = true
    queueMicrotask(() => {
      suppressPlaceholderSync = false
    })
  }

  const start = draft.value.start
  const end = draft.value.end
  if (start && !end && day.compare(start) < 0) {
    event.preventDefault()
    event.stopPropagation()
    draft.value = { start: day.copy(), end: undefined }
  }
}

const handlePresetClick = (days: number) => {
  const currentStart = draft.value.start as CalendarDate | undefined
  const next = resolvePresetRange(
    days,
    props.presetAnchor,
    currentStart,
    minValue.value,
    maxValue.value
  )
  draft.value = next
  if (!isMonthInView(next.start, placeholder.value, visibleMonths.value)) {
    placeholder.value = next.start.copy()
  }
  if (props.autoApply) {
    commitRange(next.start, next.end, false)
  }
}

const handleApplyClick = () => {
  if (!draft.value.start || !draft.value.end) return
  commitRange(draft.value.start, draft.value.end, true)
}

const isPresetSelected = (days: number) =>
  isPresetRangeActive(days, props.presetAnchor, draft.value.start, draft.value.end, maxValue.value)

const syncFromProps = () => {
  const nextRange = rangeFromProps()
  draft.value = nextRange
  const anchor = nextRange.start ?? defaultMonth()
  if (!isMonthInView(anchor, placeholder.value, visibleMonths.value)) {
    placeholder.value = anchor.copy()
  }
}

watch(
  () => [props.from, props.to],
  () => {
    const nextStart = parseSafeDate(props.from)
    const nextEnd = parseSafeDate(props.to)
    const sameStart =
      (!nextStart && !draft.value.start) ||
      (!!nextStart && !!draft.value.start && nextStart.compare(draft.value.start) === 0)
    const sameEnd =
      (!nextEnd && !draft.value.end) ||
      (!!nextEnd && !!draft.value.end && nextEnd.compare(draft.value.end) === 0)
    if (!sameStart || !sameEnd) {
      draft.value = { start: nextStart, end: nextEnd }
    }
  }
)

if (serverToday) {
  onMounted(() => {
    todayDate.value = calendarToday(timeZone)
    if (!draft.value.start) syncFromProps()
  })
}

defineExpose({ syncFromProps })
</script>

<template>
  <div
    class="w-full"
    :data-current-date="todayDate.toString()"
  >
    <range-calendar-root
      v-slot="{ weekDays, grid }"
      class="px-4 pt-3.5 pb-3"
      weekday-format="narrow"
      fixed-weeks
      :model-value="draft"
      :placeholder="placeholder"
      :number-of-months="visibleMonths"
      :paged-navigation="false"
      :locale="resolvedLocale"
      :min-value="minValue"
      :max-value="maxValue"
      :maximum-days="props.maxDays"
      :prevent-deselect="true"
      @update:model-value="handleRangeUpdate"
      @update:placeholder="handlePlaceholderUpdate"
    >
      <div class="relative">
        <range-calendar-prev
          class="text-fg hover:bg-surface-100 absolute top-0 start-0 z-10 inline-flex size-(--ui-control-h-xs) cursor-pointer items-center justify-center rounded-(--ui-button-radius) transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30"
          :aria-label="messages.common.previous"
          :data-testid="props.testId ? props.testId + '-previous' : undefined"
        >
          <tact-icon
            class="rtl:rotate-180"
            :icon="ChevronLeft"
            :size="16"
          />
        </range-calendar-prev>

        <range-calendar-next
          class="text-fg hover:bg-surface-100 absolute top-0 end-0 z-10 inline-flex size-(--ui-control-h-xs) cursor-pointer items-center justify-center rounded-(--ui-button-radius) transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-30"
          :aria-label="messages.common.next"
          :data-testid="props.testId ? props.testId + '-next' : undefined"
        >
          <tact-icon
            class="rtl:rotate-180"
            :icon="ChevronRight"
            :size="16"
          />
        </range-calendar-next>

        <div
          class="grid gap-5 sm:gap-6"
          :class="visibleMonths > 1 ? 'md:grid-cols-2' : 'grid-cols-1'"
        >
          <div
            v-for="month in grid"
            :key="month.value.toString()"
            class="min-w-0"
          >
            <div
              class="mb-2 flex min-h-(--ui-control-h-xs) items-center justify-center px-(--ui-control-h-xs)"
            >
              <span class="text-fg text-center text-sm font-semibold wrap-anywhere">
                {{ formatMonthHeading(month.value, resolvedLocale, timeZone) }}
              </span>
            </div>

            <range-calendar-grid class="w-full border-collapse">
              <range-calendar-grid-head>
                <range-calendar-grid-row class="mb-0.5 grid grid-cols-7">
                  <range-calendar-head-cell
                    v-for="day in weekDays"
                    :key="day"
                    class="text-fg-500 flex h-6 items-center justify-center text-[11px] font-medium uppercase"
                  >
                    {{ day }}
                  </range-calendar-head-cell>
                </range-calendar-grid-row>
              </range-calendar-grid-head>
              <range-calendar-grid-body>
                <range-calendar-grid-row
                  v-for="(week, weekIndex) in month.rows"
                  :key="`${month.value.toString()}-${weekIndex}`"
                  class="grid grid-cols-7"
                >
                  <range-calendar-cell
                    v-for="(day, dayIndex) in week"
                    :key="day.toString()"
                    class="relative flex items-center justify-center p-0"
                    :date="day"
                    @click.capture="handleCellClickCapture($event, day, month.value)"
                  >
                    <span
                      v-if="day.month !== month.value.month"
                      aria-hidden="true"
                      class="block h-(--ui-control-h-sm)"
                    />
                    <range-calendar-cell-trigger
                      v-else
                      v-slot="cell"
                      class="relative flex h-(--ui-control-h-sm) w-full items-center justify-center rounded-(--ui-radius-control) p-0 focus-visible:z-20 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                      :day="day"
                      :month="month.value"
                      :data-today="isToday(day) ? '' : undefined"
                    >
                      <span
                        aria-hidden="true"
                        :class="dateRangeConnectorClass({ ...cell, dayIndex })"
                      />
                      <span
                        :class="dateRangeDayButtonClass({ ...cell, today: isToday(day), dayIndex })"
                      >
                        {{ cell.dayValue }}
                      </span>
                    </range-calendar-cell-trigger>
                  </range-calendar-cell>
                </range-calendar-grid-row>
              </range-calendar-grid-body>
            </range-calendar-grid>
          </div>
        </div>
      </div>
    </range-calendar-root>

    <tact-date-range-footer
      :presets="resolvedPresets"
      :auto-apply="props.autoApply"
      :can-apply="Boolean(draft.start && draft.end)"
      :draft-range-label="draftRangeLabel"
      :apply-label="messages.dateRange.apply"
      :is-preset-selected="isPresetSelected"
      :test-id="props.testId"
      @select-preset="handlePresetClick"
      @apply="handleApplyClick"
    />
  </div>
</template>
