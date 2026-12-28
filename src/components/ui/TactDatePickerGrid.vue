<script setup lang="ts">
import type { DateValue } from "@internationalized/date"
import { computed, ref, watch } from "vue"
import {
  DatePickerCalendar,
  DatePickerCell,
  DatePickerCellTrigger,
  DatePickerGrid,
  DatePickerGridBody,
  DatePickerGridHead,
  DatePickerGridRow,
  DatePickerHeadCell,
  DatePickerHeader,
  DatePickerHeading,
  DatePickerNext,
  DatePickerPrev
} from "reka-ui"
import { ChevronDown, ChevronLeft, ChevronRight } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import { getShortMonthOptions } from "../../lib/datePicker"
import TactIcon from "./TactIcon.vue"

type PickerViewMode = "day" | "month" | "year"

const YEARS_PER_DECADE_VIEW = 12

const props = defineProps<{
  open: boolean
  isTodayDisabled: boolean
  locale: string
}>()

const emit = defineEmits<{
  (e: "go-today"): void
}>()

const placeholder = defineModel<DateValue>("placeholder", { required: true })

const { messages } = useUiKitConfig()
const viewMode = ref<PickerViewMode>("day")

const decadeStart = computed(() => Math.floor(placeholder.value.year / 10) * 10)

const yearOptions = computed(() =>
  Array.from({ length: YEARS_PER_DECADE_VIEW }, (_, i) => decadeStart.value + i)
)

const monthOptions = computed(() => getShortMonthOptions(props.locale))

const dayButtonClasses = (state: {
  selected: boolean
  today: boolean
  outsideView: boolean
  disabled: boolean
}) =>
  cn(
    "flex h-(--ui-control-h-sm) w-full max-w-(--ui-control-h-sm) items-center justify-center rounded-sm text-xs font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
    state.disabled
      ? "cursor-not-allowed text-fg-500"
      : state.selected
        ? "cursor-pointer bg-primary text-(--ui-primary-on) hover:bg-[color-mix(in_srgb,var(--ui-primary)_88%,rgb(from_var(--ui-primary-on)_calc(255_-_r)_calc(255_-_g)_calc(255_-_b)))]"
        : state.today
          ? "cursor-pointer border border-primary bg-primary-50/70 text-fg-700 hover:bg-primary-50"
          : state.outsideView
            ? "cursor-pointer text-fg-500 hover:bg-surface-100"
            : "cursor-pointer text-fg hover:bg-surface-100"
  )

const handleSelectMonth = (month: number) => {
  placeholder.value = placeholder.value.set({ month })
  viewMode.value = "day"
}

const handleSelectYear = (year: number) => {
  placeholder.value = placeholder.value.set({ year })
  viewMode.value = "month"
}

const handleShiftYear = (delta: number) => {
  placeholder.value = placeholder.value.set({ year: placeholder.value.year + delta })
}

const handleTodayClick = () => {
  emit("go-today")
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      viewMode.value = "day"
    }
  }
)
</script>

<template>
  <date-picker-calendar v-slot="{ weekDays, grid }">
    <date-picker-header
      v-if="viewMode === 'day'"
      class="mb-2.5 flex min-h-(--ui-control-h-sm) flex-wrap items-center justify-between gap-1"
    >
      <button
        type="button"
        class="text-body-sm text-fg hover:bg-surface-100 flex h-(--ui-control-h-xs) min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-sm px-2 font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
        @click="viewMode = 'month'"
      >
        <date-picker-heading class="truncate" />
        <tact-icon
          :icon="ChevronDown"
          :size="14"
          class="text-fg-400 shrink-0"
        />
      </button>

      <div class="ms-auto flex min-w-0 max-w-full flex-wrap items-center gap-1">
        <button
          type="button"
          class="h-(--ui-control-h-xs) shrink-0 rounded-sm px-2 text-xs font-medium whitespace-nowrap transition-colors"
          :disabled="props.isTodayDisabled"
          :class="
            props.isTodayDisabled
              ? 'text-fg-500 cursor-not-allowed'
              : 'bg-surface-100 text-fg-700 hover:bg-primary-50 hover:text-fg-700 cursor-pointer'
          "
          @click="handleTodayClick"
        >
          {{ messages.common.today }}
        </button>
        <date-picker-prev
          class="text-fg-500 hover:bg-surface-100 hover:text-fg flex size-(--ui-control-h-xs) cursor-pointer items-center justify-center rounded-sm transition-colors"
          :aria-label="messages.common.previous"
        >
          <tact-icon
            class="rtl:rotate-180"
            :icon="ChevronLeft"
            :size="16"
          />
        </date-picker-prev>
        <date-picker-next
          class="text-fg-500 hover:bg-surface-100 hover:text-fg flex size-(--ui-control-h-xs) cursor-pointer items-center justify-center rounded-sm transition-colors"
          :aria-label="messages.common.next"
        >
          <tact-icon
            class="rtl:rotate-180"
            :icon="ChevronRight"
            :size="16"
          />
        </date-picker-next>
      </div>
    </date-picker-header>

    <div
      v-else
      class="mb-2.5 flex h-(--ui-control-h-sm) items-center justify-between gap-2"
    >
      <button
        type="button"
        class="text-body-sm text-fg hover:bg-surface-100 flex h-(--ui-control-h-xs) cursor-pointer items-center gap-1 rounded-sm px-2 font-semibold transition-colors"
        @click="viewMode = viewMode === 'month' ? 'year' : 'day'"
      >
        <span>
          {{ viewMode === "month" ? placeholder.year : `${decadeStart}-${decadeStart + 9}` }}
        </span>
        <tact-icon
          :icon="ChevronDown"
          :size="14"
          class="text-fg-400 rotate-180"
        />
      </button>

      <div class="flex items-center gap-1">
        <button
          type="button"
          class="text-fg-500 hover:bg-surface-100 hover:text-fg flex size-(--ui-control-h-xs) cursor-pointer items-center justify-center rounded-sm transition-colors"
          :aria-label="messages.common.previous"
          @click="handleShiftYear(viewMode === 'month' ? -1 : -10)"
        >
          <tact-icon
            class="rtl:rotate-180"
            :icon="ChevronLeft"
            :size="16"
          />
        </button>
        <button
          type="button"
          class="text-fg-500 hover:bg-surface-100 hover:text-fg flex size-(--ui-control-h-xs) cursor-pointer items-center justify-center rounded-sm transition-colors"
          :aria-label="messages.common.next"
          @click="handleShiftYear(viewMode === 'month' ? 1 : 10)"
        >
          <tact-icon
            class="rtl:rotate-180"
            :icon="ChevronRight"
            :size="16"
          />
        </button>
      </div>
    </div>

    <div v-if="viewMode === 'day'">
      <date-picker-grid
        v-for="month in grid"
        :key="month.value.toString()"
        class="w-full table-fixed border-collapse"
      >
        <date-picker-grid-head>
          <date-picker-grid-row class="grid grid-cols-7">
            <date-picker-head-cell
              v-for="day in weekDays"
              :key="day"
              class="text-fg-500 flex h-(--ui-control-h-xs) items-center justify-center text-xs font-semibold uppercase"
            >
              {{ day }}
            </date-picker-head-cell>
          </date-picker-grid-row>
        </date-picker-grid-head>
        <date-picker-grid-body class="grid gap-0.5">
          <date-picker-grid-row
            v-for="(weekDates, weekIndex) in month.rows"
            :key="`${month.value.toString()}-${weekIndex}`"
            class="grid grid-cols-7"
          >
            <date-picker-cell
              v-for="weekDate in weekDates"
              :key="weekDate.toString()"
              class="flex items-center justify-center p-0"
              :date="weekDate"
            >
              <date-picker-cell-trigger
                v-slot="{ dayValue, selected, today, outsideView, disabled }"
                as-child
                :day="weekDate"
                :month="month.value"
              >
                <button
                  type="button"
                  :class="dayButtonClasses({ selected, today, outsideView, disabled })"
                >
                  {{ dayValue }}
                </button>
              </date-picker-cell-trigger>
            </date-picker-cell>
          </date-picker-grid-row>
        </date-picker-grid-body>
      </date-picker-grid>
    </div>

    <div
      v-else-if="viewMode === 'month'"
      class="grid h-60 grid-cols-3 grid-rows-4 gap-1.5 pt-1"
    >
      <button
        v-for="item in monthOptions"
        :key="item.month"
        type="button"
        class="text-body-sm flex h-full cursor-pointer items-center justify-center rounded-sm font-medium capitalize transition-colors"
        :class="
          placeholder.month === item.month
            ? 'bg-primary text-(--ui-primary-on)'
            : 'text-fg hover:bg-surface-100'
        "
        @click="handleSelectMonth(item.month)"
      >
        {{ item.label }}
      </button>
    </div>

    <div
      v-else
      class="grid h-60 grid-cols-3 grid-rows-4 gap-1.5 pt-1"
    >
      <button
        v-for="year in yearOptions"
        :key="year"
        type="button"
        class="text-body-sm flex h-full cursor-pointer items-center justify-center rounded-sm font-medium tabular-nums transition-colors"
        :class="
          placeholder.year === year
            ? 'bg-primary text-(--ui-primary-on)'
            : 'text-fg hover:bg-surface-100'
        "
        @click="handleSelectYear(year)"
      >
        {{ year }}
      </button>
    </div>
  </date-picker-calendar>
</template>
