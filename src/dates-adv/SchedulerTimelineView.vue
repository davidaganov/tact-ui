<script setup lang="ts">
import { type CalendarDate, isSameDay } from "@internationalized/date"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { colorClasses, toneStyle } from "../lib/appearance"
import translations from "./messages.json"
import { formatHour, navigateSlots } from "./slots"
import type { SchedulerEvent, SchedulerResource } from "./types"

const UNASSIGNED_ID = "__unassigned__"

const props = withDefaults(
  defineProps<{
    anchorDate: CalendarDate
    todayDate: CalendarDate | null
    hours: readonly number[]
    resources?: readonly SchedulerResource[]
    events: readonly SchedulerEvent[]
    showNowIndicator?: boolean
    nowHourDecimal?: number | null
  }>(),
  {
    resources: () => [],
    showNowIndicator: true,
    nowHourDecimal: null
  }
)

const emit = defineEmits<{
  "select-slot": [payload: { date: string; hour: number; resourceId?: string }]
  "select-event": [event: SchedulerEvent]
}>()

const { messages } = useAddonConfig("scheduler", translations)
const text = computed(() => messages.value.scheduler)
const focusedSlot = ref(0)

const activeIso = computed(() => props.anchorDate.toString())
const isToday = computed(
  () => props.todayDate !== null && isSameDay(props.anchorDate, props.todayDate)
)
const firstHour = computed(() => props.hours[0] ?? 8)
const totalHours = computed(() => Math.max(1, props.hours.length))

const dayEvents = computed(() =>
  props.events
    .filter((item) => item.date === activeIso.value)
    .sort((a, b) => a.startHour - b.startHour)
)

const resolvedResources = computed<SchedulerResource[]>(() => {
  if (props.resources.length > 0) {
    const known = new Set(props.resources.map((r) => r.id))
    const hasUnassigned = dayEvents.value.some(
      (item) => !item.resourceId || !known.has(item.resourceId)
    )
    return hasUnassigned
      ? [...props.resources, { id: UNASSIGNED_ID, name: text.value?.unassigned ?? "Unassigned" }]
      : [...props.resources]
  }

  const locations = Array.from(
    new Set(props.events.map((item) => item.location?.trim()).filter(Boolean))
  ) as string[]
  if (locations.length > 0) {
    const rows = locations.map((loc) => ({ id: loc, name: loc }))
    const hasOther = dayEvents.value.some((item) => !item.location?.trim())
    return hasOther
      ? [...rows, { id: UNASSIGNED_ID, name: text.value?.noLocation ?? "No location" }]
      : rows
  }
  return [{ id: UNASSIGNED_ID, name: text.value?.schedule ?? "Schedule" }]
})
const slotCount = computed(() => resolvedResources.value.length * props.hours.length)

const eventsForResource = (resourceId: string) => {
  if (props.resources.length > 0) {
    const known = new Set(props.resources.map((r) => r.id))
    if (resourceId === UNASSIGNED_ID) {
      return dayEvents.value.filter((item) => !item.resourceId || !known.has(item.resourceId))
    }
    return dayEvents.value.filter((item) => item.resourceId === resourceId)
  }

  if (resourceId === UNASSIGNED_ID) {
    return dayEvents.value.filter((item) => !item.location?.trim())
  }
  return dayEvents.value.filter((item) => item.location?.trim() === resourceId)
}

const shownDuration = (item: SchedulerEvent) => Math.max(0.5, item.durationHours ?? 1)

/** Events of the same time go below each other: every event takes the first lane that is free */
const rows = computed(() =>
  resolvedResources.value.map((resource) => {
    const laneEnds: number[] = []
    const bars = eventsForResource(resource.id).map((item) => {
      const free = laneEnds.findIndex((end) => end <= item.startHour)
      const lane = free === -1 ? laneEnds.length : free
      laneEnds[lane] = item.startHour + shownDuration(item)
      return { item, lane }
    })
    return { resource, bars, lanes: Math.max(1, laneEnds.length) }
  })
)

const nowLinePercent = computed<number | null>(() => {
  if (!props.showNowIndicator || !isToday.value || props.nowHourDecimal === null) return null
  const offset = props.nowHourDecimal - firstHour.value
  if (offset < 0 || offset > totalHours.value) return null
  return (offset / totalHours.value) * 100
})

const eventBarStyle = (item: SchedulerEvent, lane: number, lanes: number) => {
  const startOffset = Math.max(0, item.startHour - firstHour.value)
  const clampedDuration = Math.min(
    shownDuration(item),
    Math.max(0.5, totalHours.value - startOffset)
  )
  const left = (startOffset / totalHours.value) * 100
  const width = (clampedDuration / totalHours.value) * 100
  return {
    ...toneStyle(item.color ?? "primary"),
    top: `calc(${(lane / lanes) * 100}% + 6px)`,
    height: `calc(${100 / lanes}% - 12px)`,
    left: `calc(${left}% + 2px)`,
    width: `calc(${width}% - 4px)`
  }
}

const handleSlotClick = (hour: number, resourceId: string) => {
  emit("select-slot", {
    date: activeIso.value,
    hour,
    resourceId: resourceId === UNASSIGNED_ID ? undefined : resourceId
  })
}

const handleEventClick = (event: SchedulerEvent) => {
  emit("select-event", event)
}
</script>

<template>
  <div
    class="flex min-w-[720px] flex-col"
    data-scheduler-timeline
  >
    <div class="border-border-200 bg-surface-50 sticky top-0 z-30 flex border-b">
      <div
        class="border-border-200 bg-surface-50 text-fg-500 sticky left-0 z-40 w-44 shrink-0 border-e px-3 py-2 text-xs font-semibold"
      >
        {{ text?.resources ?? "Resources" }}
      </div>
      <div
        class="grid flex-1"
        :style="{ gridTemplateColumns: `repeat(${props.hours.length}, minmax(72px, 1fr))` }"
      >
        <div
          v-for="hour in props.hours"
          :key="hour"
          class="border-border-200 text-fg-500 border-e px-2 py-2 text-xs font-medium tabular-nums last:border-e-0"
        >
          {{ formatHour(hour) }}
        </div>
      </div>
    </div>

    <div
      class="divide-border-100 divide-y"
      data-slot-grid
    >
      <div
        v-for="({ resource, bars, lanes }, row) in rows"
        :key="resource.id"
        class="flex"
        :style="{ minHeight: `${lanes * 64}px` }"
        :data-timeline-resource="resource.id"
      >
        <div
          class="border-border-200 bg-surface sticky left-0 z-20 flex w-44 shrink-0 items-center gap-2 border-e px-3 py-2"
        >
          <span
            class="size-2.5 shrink-0 rounded-full bg-(--tone)"
            :style="toneStyle(resource.color ?? 'primary')"
            :class="colorClasses[resource.color ?? 'primary']"
            aria-hidden="true"
          />
          <div class="min-w-0">
            <p class="text-fg truncate text-xs font-semibold">
              {{ resource.name }}
            </p>
            <p
              v-if="resource.role"
              class="text-fg-500 truncate text-[11px]"
            >
              {{ resource.role }}
            </p>
          </div>
        </div>

        <div class="relative flex-1">
          <div
            class="grid h-full min-h-16"
            :style="{ gridTemplateColumns: `repeat(${props.hours.length}, minmax(72px, 1fr))` }"
          >
            <button
              v-for="(hour, column) in props.hours"
              :key="hour"
              type="button"
              data-slot-button
              class="border-border-100 hover:bg-surface-50/70 border-e transition-colors last:border-e-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
              :aria-label="`${resource.name}, ${formatHour(hour)}`"
              :tabindex="
                row * props.hours.length + column === Math.min(focusedSlot, slotCount - 1) ? 0 : -1
              "
              @focus="focusedSlot = row * props.hours.length + column"
              @click="() => handleSlotClick(hour, resource.id)"
              @keydown="(event) => navigateSlots(event, props.hours.length)"
            />
          </div>

          <div
            v-if="nowLinePercent !== null"
            class="bg-danger pointer-events-none absolute inset-y-0 z-15 w-0.5"
            :style="{ left: `${nowLinePercent}%` }"
            data-now-indicator
          />

          <button
            v-for="{ item, lane } in bars"
            :key="item.id"
            type="button"
            class="absolute z-10 flex cursor-pointer flex-col justify-center overflow-hidden rounded-(--ui-radius-sm) border border-(--tone)/40 bg-(--soft) px-2 text-start text-(--ink) transition-shadow hover:shadow-1 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
            :style="eventBarStyle(item, lane, lanes)"
            :class="colorClasses[item.color ?? 'primary']"
            :data-scheduler-event="item.id"
            @click.stop="() => handleEventClick(item)"
          >
            <span class="truncate text-xs font-semibold">{{ item.title }}</span>
            <span class="truncate text-[11px] opacity-85 tabular-nums">
              {{ formatHour(item.startHour) }}–{{
                formatHour(item.startHour + (item.durationHours ?? 1))
              }}
            </span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
