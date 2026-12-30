<script setup lang="ts">
import { type CalendarDate, isSameDay, startOfMonth, startOfWeek } from "@internationalized/date"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { colorClasses, toneStyle } from "../lib/appearance"
import { formatMessage } from "../lib/formatMessage"
import translations from "./messages.json"
import { formatHour, navigateSlots } from "./slots"
import type { SchedulerEvent } from "./types"

const props = withDefaults(
  defineProps<{
    anchorDate: CalendarDate
    todayDate: CalendarDate | null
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
  "show-day": [iso: string]
  "select-event": [event: SchedulerEvent]
}>()

const { messages } = useAddonConfig("scheduler", translations)
const text = computed(() => messages.value.scheduler)
const focusedDay = ref(0)

const monthGridStart = computed(() => startOfWeek(startOfMonth(props.anchorDate), props.locale))

const weekdayHeaders = computed(() => {
  const formatter = new Intl.DateTimeFormat(props.locale, { weekday: "short" })
  return Array.from({ length: 7 }, (_, i) =>
    formatter.format(monthGridStart.value.add({ days: i }).toDate(props.timeZone))
  )
})

const dayFormatter = computed(() => new Intl.DateTimeFormat(props.locale, { dateStyle: "full" }))

const monthCells = computed(() =>
  Array.from({ length: 42 }, (_, offset) => {
    const day = monthGridStart.value.add({ days: offset })
    const iso = day.toString()
    const list = props.eventsByDate.get(iso) ?? []
    return {
      iso,
      day,
      isCurrentMonth: day.month === props.anchorDate.month,
      isToday: props.todayDate !== null && isSameDay(day, props.todayDate),
      label: dayFormatter.value.format(day.toDate(props.timeZone)),
      visibleEvents: list.slice(0, props.maxVisiblePerDay),
      overflowCount: Math.max(0, list.length - props.maxVisiblePerDay)
    }
  })
)

const handleDayClick = (iso: string) => {
  emit("select-day", iso)
}

const moreLabel = (count: number) => formatMessage(text.value?.more ?? "+{count} more", { count })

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

    <div
      class="grid grid-cols-7"
      data-slot-grid
    >
      <div
        v-for="(cell, index) in monthCells"
        :key="cell.iso"
        class="border-border-100 relative flex min-h-24 flex-col gap-1 border-e border-b p-1.5 text-start [&:nth-child(7n)]:border-e-0"
        :class="cell.isCurrentMonth ? 'bg-surface' : 'bg-surface-50/45'"
        :data-month-day="cell.iso"
      >
        <button
          type="button"
          data-slot-button
          class="hover:bg-surface-50/70 absolute inset-0 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
          :aria-label="cell.label"
          :tabindex="index === focusedDay ? 0 : -1"
          @focus="focusedDay = index"
          @click="() => handleDayClick(cell.iso)"
          @keydown="(event) => navigateSlots(event, 7)"
        />
        <div class="pointer-events-none relative flex items-center justify-between">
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

        <div class="pointer-events-none relative flex flex-col gap-1">
          <button
            v-for="item in cell.visibleEvents"
            :key="item.id"
            type="button"
            :style="toneStyle(item.color ?? 'primary')"
            class="pointer-events-auto flex w-full cursor-pointer items-center gap-1 rounded-(--ui-radius-xs) border border-(--tone)/30 bg-(--soft) px-1.5 py-0.5 text-start text-[11px] font-medium text-(--ink) transition-shadow hover:shadow-1 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
            :class="colorClasses[item.color ?? 'primary']"
            :data-scheduler-event="item.id"
            @click="() => handleEventClick(item)"
          >
            <span class="shrink-0 opacity-75 tabular-nums">
              {{ formatHour(item.startHour) }}
            </span>
            <span class="truncate">{{ item.title }}</span>
          </button>

          <button
            v-if="cell.overflowCount > 0"
            type="button"
            class="text-fg-500 hover:text-fg pointer-events-auto w-full cursor-pointer rounded-(--ui-radius-xs) px-1 py-0.5 text-start text-[11px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
            :aria-label="`${moreLabel(cell.overflowCount)}, ${cell.label}`"
            @click="() => emit('show-day', cell.iso)"
          >
            {{ moreLabel(cell.overflowCount) }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
