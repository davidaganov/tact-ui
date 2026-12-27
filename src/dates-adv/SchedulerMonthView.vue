<script setup lang="ts">
import { type CalendarDate, isSameDay, startOfMonth, startOfWeek } from "@internationalized/date"
import { computed } from "vue"
import { colorClasses, toneStyle } from "../lib/appearance"
import type { SchedulerEvent } from "./types"

const props = withDefaults(
  defineProps<{
    anchorDate: CalendarDate
    todayDate: CalendarDate
    locale: string
    timeZone: string
    eventsByDate: Map<string, SchedulerEvent[]>
    maxVisiblePerDay?: number
  }>(),
  {
    maxVisiblePerDay: 3
  }
)

const emit = defineEmits<{
  "select-day": [iso: string]
  "select-event": [event: SchedulerEvent]
}>()

const monthGridStart = computed(() => startOfWeek(startOfMonth(props.anchorDate), props.locale))

const weekdayHeaders = computed(() => {
  const formatter = new Intl.DateTimeFormat(props.locale, { weekday: "short" })
  return Array.from({ length: 7 }, (_, i) =>
    formatter.format(monthGridStart.value.add({ days: i }).toDate(props.timeZone))
  )
})

const monthCells = computed(() =>
  Array.from({ length: 42 }, (_, offset) => {
    const day = monthGridStart.value.add({ days: offset })
    const iso = day.toString()
    const list = props.eventsByDate.get(iso) ?? []
    return {
      iso,
      day,
      isCurrentMonth: day.month === props.anchorDate.month,
      isToday: isSameDay(day, props.todayDate),
      visibleEvents: list.slice(0, props.maxVisiblePerDay),
      overflowCount: Math.max(0, list.length - props.maxVisiblePerDay)
    }
  })
)

const formatHourShort = (hour: number) => `${String(hour).padStart(2, "0")}:00`

const handleDayClick = (iso: string) => {
  emit("select-day", iso)
}

const handleEventClick = (event: SchedulerEvent) => {
  emit("select-event", event)
}
</script>

<template>
  <div
    class="flex min-w-[600px] flex-col"
    data-scheduler-month
  >
    <div class="border-border-200 bg-surface-50 sticky top-0 z-30 grid grid-cols-7 border-b">
      <div
        v-for="label in weekdayHeaders"
        :key="label"
        class="border-border-200 text-fg-500 border-e px-2.5 py-2 text-xs font-medium capitalize last:border-e-0"
      >
        {{ label }}
      </div>
    </div>

    <div class="grid grid-cols-7">
      <div
        v-for="cell in monthCells"
        :key="cell.iso"
        role="button"
        tabindex="0"
        class="border-border-100 hover:bg-surface-50/70 flex min-h-24 flex-col gap-1 border-e border-b p-1.5 text-start transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none [&:nth-child(7n)]:border-e-0"
        :class="cell.isCurrentMonth ? 'bg-surface' : 'bg-surface-50/45'"
        :aria-label="`Day ${cell.iso}`"
        :data-month-day="cell.iso"
        @click="() => handleDayClick(cell.iso)"
        @keydown.enter.self="() => handleDayClick(cell.iso)"
        @keydown.space.prevent.self="() => handleDayClick(cell.iso)"
      >
        <div class="flex items-center justify-between">
          <span
            class="inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums"
            :style="cell.isToday ? toneStyle('primary') : undefined"
            :class="
              cell.isToday
                ? [colorClasses.primary, 'bg-(--tone) text-(--on)']
                : cell.isCurrentMonth
                  ? 'text-fg'
                  : 'text-fg-500'
            "
          >
            {{ cell.day.day }}
          </span>
        </div>

        <div class="flex flex-col gap-1">
          <button
            v-for="item in cell.visibleEvents"
            :key="item.id"
            type="button"
            :style="toneStyle(item.color ?? 'primary')"
            class="flex w-full cursor-pointer items-center gap-1 rounded-(--ui-radius-xs) border border-(--tone)/30 bg-(--soft) px-1.5 py-0.5 text-start text-[11px] font-medium text-(--ink) transition-shadow hover:shadow-1 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
            :class="colorClasses[item.color ?? 'primary']"
            :data-scheduler-event="item.id"
            @click.stop="() => handleEventClick(item)"
          >
            <span class="shrink-0 opacity-75 tabular-nums">
              {{ formatHourShort(item.startHour) }}
            </span>
            <span class="truncate">{{ item.title }}</span>
          </button>

          <span
            v-if="cell.overflowCount > 0"
            class="text-fg-500 px-1 text-[11px] font-medium"
          >
            +{{ cell.overflowCount }} more
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
