<script setup lang="ts">
import {
  type CalendarDate,
  getLocalTimeZone,
  isSameDay,
  parseDate,
  startOfWeek,
  today
} from "@internationalized/date"
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef } from "vue"
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Plus } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactScrollBlock from "../components/ui/TactScrollBlock.vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import TactTabStrip from "../components/ui/TactTabStrip.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { animateCapturedHeights, captureHeights } from "../lib/animateHeight"
import { colorClasses, toneStyle } from "../lib/appearance"
import { useDragTilt } from "../lib/useDragTilt"
import { useTouchHold } from "../lib/useTouchHold"
import translations from "./messages.json"
import SchedulerEventDialog from "./SchedulerEventDialog.vue"
import SchedulerMonthView from "./SchedulerMonthView.vue"
import SchedulerTimelineView from "./SchedulerTimelineView.vue"
import { formatHour, navigateSlots } from "./slots"
import type {
  SchedulerEvent,
  SchedulerEventMovePayload,
  SchedulerEventResizePayload,
  SchedulerResource,
  SchedulerView
} from "./types"

interface ActiveEventDrag {
  event: SchedulerEvent
  pointerId: number
  isTouch: boolean
  originDate: string
  originHour: number
  currentDate: string
  currentHour: number
  startX: number
  startY: number
  offsetX: number
  offsetY: number
  x: number
  y: number
  width: number
  active: boolean
}

interface ActiveEventResize {
  event: SchedulerEvent
  pointerId: number
  startY: number
  startDuration: number
  currentDuration: number
  rowHeight: number
}

interface DroppingEvent {
  event: SchedulerEvent
  width: number
  fromX: number
  fromY: number
  fromTilt: number
  toX: number
  toY: number
  displayHour: number
}

const DRAG_THRESHOLD = 5

const props = withDefaults(
  defineProps<{
    startHour?: number
    endHour?: number
    draggable?: boolean
    resizable?: boolean
    editable?: boolean
    dragEffect?: "smooth" | "none"
    showNowIndicator?: boolean
    currentTimeHour?: number
    showAddButton?: boolean
    addLabel?: string
    resources?: readonly SchedulerResource[]
    ariaLabel?: string
  }>(),
  {
    startHour: 8,
    endHour: 18,
    draggable: true,
    resizable: true,
    editable: true,
    dragEffect: "smooth",
    showNowIndicator: true,
    currentTimeHour: undefined,
    showAddButton: true,
    addLabel: undefined,
    resources: () => [],
    ariaLabel: undefined
  }
)

const eventsModel = defineModel<SchedulerEvent[]>("events", { default: () => [] })
const dateModel = defineModel<string>("date", { default: "" })
const viewModel = defineModel<SchedulerView>("view", { default: "week" })

const emit = defineEmits<{
  "event-click": [event: SchedulerEvent]
  "slot-click": [payload: { date: string; hour: number; resourceId?: string }]
  "event-move": [payload: SchedulerEventMovePayload]
  "event-resize": [payload: SchedulerEventResizePayload]
  "create-event": [event: SchedulerEvent]
  "update-event": [event: SchedulerEvent]
  "delete-event": [eventId: string]
}>()

const { locale, messages, portalTarget } = useAddonConfig("scheduler", translations)
const schedulerText = computed(() => messages.value.scheduler)
const viewOptions = computed(() => [
  { value: "week", label: schedulerText.value?.viewWeek ?? "Week" },
  { value: "day", label: schedulerText.value?.viewDay ?? "Day" },
  { value: "month", label: schedulerText.value?.viewMonth ?? "Month" },
  { value: "timeline", label: schedulerText.value?.viewTimeline ?? "Timeline" },
  { value: "agenda", label: schedulerText.value?.viewAgenda ?? "Agenda" }
])
const todayLabel = computed(
  () => schedulerText.value?.today ?? messages.value.common.today ?? "Today"
)
const addButtonLabel = computed(() => props.addLabel ?? schedulerText.value?.add ?? "Add")
const timeZone = getLocalTimeZone()
// The server may live in another day, so today is marked only in the browser
const todayDate = shallowRef<CalendarDate | null>(null)
const gridRef = ref<HTMLElement | null>(null)
const drag = ref<ActiveEventDrag | null>(null)
const dropping = ref<DroppingEvent | null>(null)
const droppingOverlayRef = ref<HTMLElement | null>(null)
const resize = ref<ActiveEventResize | null>(null)
const dialogOpen = ref(false)
const editingEvent = ref<SchedulerEvent | null>(null)
const draftDate = ref("")
const draftHour = ref(props.startHour)
const draftResourceId = ref<string | undefined>(undefined)
const liveNowHour = ref<number | null>(null)
const { tilt, start: startTilt, move: moveTilt, stop: stopTilt } = useDragTilt()
const { hold, release, hasMovedAway, keepStill } = useTouchHold(gridRef, () =>
  Boolean(drag.value?.active)
)
const focusedSlot = ref(0)
let suppressNextClick = false
let nowTimer: ReturnType<typeof setInterval> | null = null
let dropAnim: Animation | null = null
let dropTimer: ReturnType<typeof setTimeout> | null = null

const activeLocale = computed(() => locale.value.code || "en-US")

const anchorDate = computed<CalendarDate>(() => {
  if (dateModel.value) {
    try {
      return parseDate(dateModel.value)
    } catch {
      return today(timeZone)
    }
  }
  return today(timeZone)
})

const isToday = (day: CalendarDate) => todayDate.value !== null && isSameDay(day, todayDate.value)

const weekStart = computed(() => startOfWeek(anchorDate.value, activeLocale.value))

const visibleDays = computed<CalendarDate[]>(() => {
  if (viewModel.value === "day") return [anchorDate.value]
  return Array.from({ length: 7 }, (_, offset) => weekStart.value.add({ days: offset }))
})

// An event outside of the usual hours widens the grid, otherwise nobody would see it
const hours = computed<number[]>(() => {
  const isSingleDay = viewModel.value === "day" || viewModel.value === "timeline"
  const days = isSingleDay ? [anchorDate.value] : visibleDays.value
  const shown = new Set(days.map((day) => day.toString()))
  const events = eventsModel.value.filter((item) => shown.has(item.date))
  const start = Math.min(props.startHour, ...events.map((item) => item.startHour))
  const end = Math.max(
    props.endHour,
    ...events.map((item) => item.startHour + (item.durationHours ?? 1))
  )
  const from = Math.max(0, Math.min(23, Math.floor(start)))
  const to = Math.max(from + 1, Math.min(24, Math.ceil(end)))
  return Array.from({ length: to - from }, (_, i) => from + i)
})
const lastHour = computed(() => hours.value.at(-1) ?? props.startHour)

const effectiveNowHour = computed<number | null>(() => {
  if (!props.showNowIndicator) return null
  if (typeof props.currentTimeHour === "number" && Number.isFinite(props.currentTimeHour)) {
    return props.currentTimeHour
  }
  return liveNowHour.value
})

const headerTitle = computed(() => {
  const showDay = viewModel.value === "day" || viewModel.value === "timeline"
  const formatter = new Intl.DateTimeFormat(activeLocale.value, {
    month: "long",
    year: "numeric",
    ...(showDay ? { day: "numeric" } : {})
  })
  return formatter.format(anchorDate.value.toDate(timeZone))
})

const displayedEvents = computed(() => {
  const dragState = drag.value
  const resizeState = resize.value
  if (!dragState?.active && !resizeState) return eventsModel.value
  return eventsModel.value.map((item) => {
    if (dragState?.active && item.id === dragState.event.id) {
      return { ...item, date: dragState.currentDate, startHour: dragState.currentHour }
    }
    if (resizeState && item.id === resizeState.event.id) {
      return { ...item, durationHours: resizeState.currentDuration }
    }
    return item
  })
})

const eventsByDate = computed(() => {
  const map = new Map<string, SchedulerEvent[]>()
  for (const item of displayedEvents.value) {
    const list = map.get(item.date)
    if (list) list.push(item)
    else map.set(item.date, [item])
  }
  for (const list of map.values()) {
    list.sort((a, b) => a.startHour - b.startHour)
  }
  return map
})

const agendaGroups = computed(() =>
  visibleDays.value
    .map((day) => {
      const iso = day.toString()
      return {
        iso,
        day,
        isToday: isToday(day),
        events: eventsByDate.value.get(iso) ?? []
      }
    })
    .filter((group) => group.events.length > 0)
)

const readCurrentHourDecimal = () => {
  const now = new Date()
  return now.getHours() + now.getMinutes() / 60
}

const formatDayWeekday = (day: CalendarDate) =>
  new Intl.DateTimeFormat(activeLocale.value, { weekday: "short" }).format(day.toDate(timeZone))

const formatAgendaDate = (day: CalendarDate) =>
  new Intl.DateTimeFormat(activeLocale.value, {
    weekday: "long",
    month: "short",
    day: "numeric"
  }).format(day.toDate(timeZone))

const currentSlot = computed(() =>
  Math.min(focusedSlot.value, hours.value.length * visibleDays.value.length - 1)
)

const slotKey = (iso: string, hour: number) => `${iso}:${hour}`

const eventsAt = (iso: string, hour: number) =>
  (eventsByDate.value.get(iso) ?? []).filter((item) => Math.floor(item.startHour) === hour)

const nowOffsetPercent = (day: CalendarDate, hour: number): number | null => {
  const now = effectiveNowHour.value
  if (now === null || !isToday(day)) return null
  if (Math.floor(now) !== hour) return null
  return Math.max(0, Math.min(100, (now - hour) * 100))
}

const eventHeightStyle = (item: SchedulerEvent) => {
  const duration = Math.max(1, item.durationHours ?? 1)
  if (duration <= 1) return undefined
  return { minHeight: `${Math.min(duration, 6) * 44}px` }
}

const handleStep = (direction: -1 | 1) => {
  if (viewModel.value === "month") {
    dateModel.value = anchorDate.value.add({ months: direction }).toString()
    return
  }
  const delta =
    viewModel.value === "day" || viewModel.value === "timeline" ? direction : direction * 7
  dateModel.value = anchorDate.value.add({ days: delta }).toString()
}

const handleToday = () => {
  dateModel.value = today(timeZone).toString()
}

const handleViewChange = (next: string) => {
  if (
    next === "week" ||
    next === "day" ||
    next === "month" ||
    next === "timeline" ||
    next === "agenda"
  ) {
    viewModel.value = next
  }
}

const openCreateDialog = (iso?: string, hour?: number, resourceId?: string) => {
  editingEvent.value = null
  draftDate.value = iso ?? anchorDate.value.toString()
  draftHour.value = hour ?? hours.value[0] ?? 9
  draftResourceId.value = resourceId
  dialogOpen.value = true
}

const openEditDialog = (event: SchedulerEvent) => {
  editingEvent.value = event
  dialogOpen.value = true
}

const handleAddClick = () => {
  openCreateDialog()
}

const handleCreateEvent = (event: SchedulerEvent) => {
  eventsModel.value = [...eventsModel.value, event]
  emit("create-event", event)
}

const handleUpdateEvent = (updated: SchedulerEvent) => {
  eventsModel.value = eventsModel.value.map((item) => (item.id === updated.id ? updated : item))
  emit("update-event", updated)
}

const changeEvent = (eventId: string, changes: Partial<SchedulerEvent>) => {
  eventsModel.value = eventsModel.value.map((item) =>
    item.id === eventId ? { ...item, ...changes } : item
  )
}

const moveEvent = (event: SchedulerEvent, date: string, startHour: number) => {
  changeEvent(event.id, { date, startHour })
  emit("event-move", { event, date, startHour })
}

const handleDeleteEvent = (eventId: string) => {
  eventsModel.value = eventsModel.value.filter((item) => item.id !== eventId)
  emit("delete-event", eventId)
}

const handleEventClick = (event: SchedulerEvent) => {
  if (suppressNextClick) return
  emit("event-click", event)
  if (props.editable) {
    openEditDialog(event)
  }
}

const handleSlotClick = (iso: string, hour: number, resourceId?: string) => {
  if (suppressNextClick) return
  emit("slot-click", { date: iso, hour, resourceId })
  if (props.showAddButton) {
    openCreateDialog(iso, hour, resourceId)
  }
}

const handleMonthDayClick = (iso: string) => {
  handleSlotClick(iso, hours.value[0] ?? 9)
}

const handleShowDay = (iso: string) => {
  dateModel.value = iso
  viewModel.value = "day"
}

const handleTimelineSlotClick = (payload: { date: string; hour: number; resourceId?: string }) => {
  handleSlotClick(payload.date, payload.hour, payload.resourceId)
}

const findEventElement = (eventId: string) =>
  Array.from(gridRef.value?.querySelectorAll<HTMLElement>("[data-scheduler-event]") ?? []).find(
    (element) => element.dataset.schedulerEvent === eventId
  )

const findHoveredSlot = (clientX: number, clientY: number) => {
  const root = gridRef.value
  if (!root) return null
  const slotEls = Array.from(root.querySelectorAll<HTMLElement>("[data-slot-date]"))
  const hit = slotEls.find((el) => {
    const rect = el.getBoundingClientRect()
    return (
      clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom
    )
  })
  if (!hit) return null
  const date = hit.dataset.slotDate
  const hour = Number(hit.dataset.slotHour)
  if (!date || Number.isNaN(hour)) return null
  return { date, hour }
}

const cleanupListeners = () => {
  if (typeof window === "undefined") return
  window.removeEventListener("pointermove", handleWindowPointerMove)
  window.removeEventListener("pointerup", handleWindowPointerUp)
  window.removeEventListener("pointercancel", handleWindowPointerCancel)
  window.removeEventListener("keydown", handleWindowKeydown)
  document.body.style.userSelect = ""
  document.body.style.cursor = ""
}

const activateDrag = (clientX: number) => {
  if (!drag.value) return
  drag.value.active = true
  suppressNextClick = true
  if (props.dragEffect === "smooth") startTilt(clientX)
  document.body.style.userSelect = "none"
  document.body.style.cursor = "grabbing"
}

const handleWindowPointerMove = (event: PointerEvent) => {
  if (!isActivePointer(event)) return
  const resizeState = resize.value
  if (resizeState) {
    const deltaHours = Math.round((event.clientY - resizeState.startY) / resizeState.rowHeight)
    const { event: resized, startDuration } = resizeState
    // The event may already be shorter or longer than that, and a mere touch must not change it
    const longest = Math.max(startDuration, Math.min(8, lastHour.value + 1 - resized.startHour))
    const shortest = Math.min(startDuration, 1)
    const nextDuration = Math.max(shortest, Math.min(longest, startDuration + deltaHours))
    if (nextDuration !== resizeState.currentDuration) {
      const rowEls =
        props.dragEffect === "smooth" && gridRef.value
          ? Array.from(gridRef.value.querySelectorAll<HTMLElement>("[data-slot-row]"))
          : []
      const beforeHeights = captureHeights(rowEls)
      resizeState.currentDuration = nextDuration
      if (beforeHeights.size > 0) {
        void nextTick(() => animateCapturedHeights(beforeHeights, 180))
      }
    }
    return
  }

  const state = drag.value
  if (!state) return

  const dx = event.clientX - state.startX
  const dy = event.clientY - state.startY

  if (!state.active) {
    if (state.isTouch) {
      if (hasMovedAway(event)) finishPointerInteraction(true)
      return
    }
    if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
    activateDrag(event.clientX)
  }

  if (props.dragEffect === "smooth") moveTilt(event.clientX)
  state.x = event.clientX - state.offsetX
  state.y = event.clientY - state.offsetY

  const hit = findHoveredSlot(event.clientX, event.clientY)
  if (!hit) return
  // The minutes stay: 9:30 becomes 12:30
  const hour = hit.hour + (state.originHour % 1)
  if (hit.date !== state.currentDate || hour !== state.currentHour) {
    const rowEls =
      props.dragEffect === "smooth" && gridRef.value
        ? Array.from(gridRef.value.querySelectorAll<HTMLElement>("[data-slot-row]"))
        : []
    const beforeHeights = captureHeights(rowEls)
    state.currentDate = hit.date
    state.currentHour = hour
    if (beforeHeights.size > 0) {
      void nextTick(() => animateCapturedHeights(beforeHeights, 220))
    }
  }
}

const cancelDropAnimation = () => {
  if (dropAnim) {
    try {
      dropAnim.cancel()
    } catch {
      /* ignore */
    }
    dropAnim = null
  }
  if (dropTimer) {
    clearTimeout(dropTimer)
    dropTimer = null
  }
  dropping.value = null
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

const finishPointerInteraction = (cancelled: boolean) => {
  const resizeState = resize.value
  if (resizeState) {
    cleanupListeners()
    resize.value = null
    if (!cancelled && resizeState.currentDuration !== resizeState.startDuration) {
      changeEvent(resizeState.event.id, { durationHours: resizeState.currentDuration })
      emit("event-resize", {
        event: resizeState.event,
        durationHours: resizeState.currentDuration
      })
    }
    setTimeout(() => {
      suppressNextClick = false
    }, 0)
    return
  }

  const state = drag.value
  const releaseTilt = tilt.value
  release()
  stopTilt()
  cleanupListeners()

  if (!state || !state.active) {
    drag.value = null
    return
  }

  const moved =
    !cancelled && (state.currentDate !== state.originDate || state.currentHour !== state.originHour)
  if (moved) moveEvent(state.event, state.currentDate, state.currentHour)

  const shouldAnimateSettle =
    props.dragEffect === "smooth" &&
    !prefersReducedMotion() &&
    typeof Element !== "undefined" &&
    typeof Element.prototype.animate === "function"

  if (shouldAnimateSettle && gridRef.value) {
    cancelDropAnimation()
    const eventSnapshot = state.event
    const fromX = state.x
    const fromY = state.y
    const fromWidth = state.width
    const targetHour = moved ? state.currentHour : state.originHour
    drag.value = null

    void nextTick(() => {
      const targetEl = findEventElement(eventSnapshot.id)
      if (!targetEl) return
      const targetRect = targetEl.getBoundingClientRect()
      dropping.value = {
        event: eventSnapshot,
        width: targetRect.width || fromWidth,
        fromX,
        fromY,
        fromTilt: releaseTilt,
        toX: targetRect.left,
        toY: targetRect.top,
        displayHour: targetHour
      }

      void nextTick(() => {
        const overlay = droppingOverlayRef.value
        if (!overlay || !dropping.value) {
          cancelDropAnimation()
          return
        }
        const snap = dropping.value
        const anim = overlay.animate(
          [
            {
              transform: `translate3d(${snap.fromX}px, ${snap.fromY}px, 0) rotate(${snap.fromTilt.toFixed(2)}deg) scale(1.03)`
            },
            {
              transform: `translate3d(${snap.toX}px, ${snap.toY}px, 0) rotate(0deg) scale(1)`
            }
          ],
          {
            duration: 230,
            easing: "cubic-bezier(0.22, 1.14, 0.36, 1)",
            fill: "forwards"
          }
        )
        dropAnim = anim
        const finishSettle = () => {
          if (dropAnim === anim) dropAnim = null
          if (dropTimer) {
            clearTimeout(dropTimer)
            dropTimer = null
          }
          dropping.value = null
        }
        anim.onfinish = finishSettle
        anim.oncancel = finishSettle
        dropTimer = setTimeout(finishSettle, 270)
      })
    })
  } else {
    drag.value = null
  }

  // After a touch the click comes with a delay
  setTimeout(
    () => {
      suppressNextClick = false
    },
    state.isTouch ? 400 : 0
  )
}

const isActivePointer = ({ pointerId }: PointerEvent) =>
  pointerId === (resize.value ?? drag.value)?.pointerId
const handleWindowPointerUp = (event: PointerEvent) => {
  if (isActivePointer(event)) finishPointerInteraction(false)
}
const handleWindowPointerCancel = (event: PointerEvent) => {
  if (isActivePointer(event)) finishPointerInteraction(true)
}
const handleWindowKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape") finishPointerInteraction(true)
}

const attachPointerListeners = () => {
  window.addEventListener("pointermove", handleWindowPointerMove)
  window.addEventListener("pointerup", handleWindowPointerUp)
  window.addEventListener("pointercancel", handleWindowPointerCancel)
  window.addEventListener("keydown", handleWindowKeydown)
}

const handleEventPointerDown = (event: PointerEvent, item: SchedulerEvent) => {
  if (!props.draggable || event.button !== 0 || drag.value?.active) return
  cancelDropAnimation()
  const el = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  if (!el) return
  const rect = el.getBoundingClientRect()

  drag.value = {
    event: item,
    pointerId: event.pointerId,
    isTouch: event.pointerType === "touch",
    originDate: item.date,
    originHour: item.startHour,
    currentDate: item.date,
    currentHour: item.startHour,
    startX: event.clientX,
    startY: event.clientY,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
    x: rect.left,
    y: rect.top,
    width: rect.width,
    active: false
  }

  attachPointerListeners()
  if (drag.value.isTouch) hold(event, () => activateDrag(event.clientX))
}

const handleResizePointerDown = (event: PointerEvent, item: SchedulerEvent) => {
  if (!props.resizable || event.button !== 0) return
  event.stopPropagation()
  event.preventDefault()
  const rowEl = gridRef.value?.querySelector<HTMLElement>("[data-slot-row]")
  const rowHeight = Math.max(40, rowEl?.getBoundingClientRect().height || 56)

  suppressNextClick = true
  document.body.style.userSelect = "none"
  document.body.style.cursor = "ns-resize"

  resize.value = {
    event: item,
    pointerId: event.pointerId,
    startY: event.clientY,
    startDuration: item.durationHours ?? 1,
    currentDuration: item.durationHours ?? 1,
    rowHeight
  }

  attachPointerListeners()
}

const handleEventKeydown = async (event: KeyboardEvent, item: SchedulerEvent) => {
  if (!props.draggable || !event.altKey) return
  if (event.key === "ArrowUp" || event.key === "ArrowDown") {
    event.preventDefault()
    const nextHour = item.startHour + (event.key === "ArrowUp" ? -1 : 1)
    const row = Math.floor(nextHour)
    if (row < hours.value[0]! || row > lastHour.value) return
    moveEvent(item, item.date, nextHour)
  } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault()
    try {
      const nextDate = parseDate(item.date).add({ days: event.key === "ArrowLeft" ? -1 : 1 })
      moveEvent(item, nextDate.toString(), item.startHour)
    } catch {
      return
    }
  } else return

  // The event is drawn anew in another slot
  await nextTick()
  findEventElement(item.id)?.focus()
}

onMounted(() => {
  const update = () => {
    liveNowHour.value = readCurrentHourDecimal()
    if (!isToday(today(timeZone))) todayDate.value = today(timeZone)
  }
  update()
  nowTimer = setInterval(update, 60_000)
})

onBeforeUnmount(() => {
  cleanupListeners()
  cancelDropAnimation()
  if (nowTimer) {
    clearInterval(nowTimer)
    nowTimer = null
  }
})
</script>

<template>
  <div
    role="region"
    class="border-border-200 bg-surface flex w-full min-w-0 flex-col overflow-hidden rounded-(--ui-card-radius) border"
    :aria-label="props.ariaLabel ?? schedulerText?.label ?? 'Schedule calendar'"
  >
    <div
      class="border-border-200 bg-surface-50 flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2.5"
    >
      <div class="flex items-center gap-1.5">
        <tact-button
          size="xs"
          color="neutral"
          variant="outline"
          :icon="ChevronLeft"
          :aria-label="schedulerText?.previousPeriod ?? 'Previous period'"
          :title="schedulerText?.previousPeriod ?? 'Previous period'"
          @click="() => handleStep(-1)"
        />
        <tact-button
          size="xs"
          color="neutral"
          variant="outline"
          @click="handleToday"
        >
          {{ todayLabel }}
        </tact-button>
        <tact-button
          size="xs"
          color="neutral"
          variant="outline"
          :icon="ChevronRight"
          :aria-label="schedulerText?.nextPeriod ?? 'Next period'"
          :title="schedulerText?.nextPeriod ?? 'Next period'"
          @click="() => handleStep(1)"
        />
        <h3 class="text-fg ms-2 text-sm font-semibold capitalize">
          {{ headerTitle }}
        </h3>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <slot name="header-actions" />
        <tact-tab-strip
          size="sm"
          :model-value="viewModel"
          :options="viewOptions"
          @update:model-value="handleViewChange"
        />
        <tact-button
          v-if="props.showAddButton"
          size="sm"
          color="primary"
          variant="solid"
          :prepend-icon="Plus"
          @click="handleAddClick"
        >
          {{ addButtonLabel }}
        </tact-button>
      </div>
    </div>

    <tact-scroll-block
      v-if="viewModel === 'week' || viewModel === 'day'"
      orientation="both"
      type="hover"
      class="max-h-96"
    >
      <div
        ref="gridRef"
        data-slot-grid
        class="flex flex-col pe-3 pb-2.5"
        :class="viewModel === 'week' ? 'min-w-[680px]' : 'min-w-full'"
      >
        <div
          class="border-border-200 bg-surface-50 sticky top-0 z-30 grid border-b"
          :class="
            viewModel === 'week'
              ? 'grid-cols-[64px_repeat(7,minmax(86px,1fr))]'
              : 'grid-cols-[64px_1fr]'
          "
        >
          <div class="border-border-200 border-e px-2 py-2" />
          <div
            v-for="day in visibleDays"
            :key="day.toString()"
            class="border-border-200 flex items-center justify-between border-e px-2.5 py-2 last:border-e-0"
          >
            <span class="text-fg-500 text-xs font-medium capitalize">
              {{ formatDayWeekday(day) }}
            </span>
            <span
              class="inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums"
              :style="isToday(day) ? toneStyle('primary') : undefined"
              :class="isToday(day) ? [colorClasses.primary, 'bg-(--tone) text-(--on)'] : 'text-fg'"
            >
              {{ day.day }}
            </span>
          </div>
        </div>

        <div
          v-for="(hour, row) in hours"
          :key="hour"
          class="border-border-100 grid min-h-14 border-b last:border-b-0"
          :class="
            viewModel === 'week'
              ? 'grid-cols-[64px_repeat(7,minmax(86px,1fr))]'
              : 'grid-cols-[64px_1fr]'
          "
          :data-slot-row="hour"
        >
          <div
            class="border-border-100 text-fg-500 border-e px-2 py-1.5 text-end text-[11px] tabular-nums"
          >
            {{ formatHour(hour) }}
          </div>

          <div
            v-for="(day, column) in visibleDays"
            :key="slotKey(day.toString(), hour)"
            class="border-border-100 relative min-h-14 border-e p-1 last:border-e-0"
            :class="[
              props.dragEffect === 'none'
                ? ''
                : 'transition-colors duration-(--ui-dur-fast) ease-(--ui-ease)',
              drag?.active &&
              drag.currentDate === day.toString() &&
              Math.floor(drag.currentHour) === hour
                ? 'bg-primary-50/55 ring-1 ring-inset ring-primary/50'
                : ''
            ]"
            :data-slot="slotKey(day.toString(), hour)"
            :data-slot-date="day.toString()"
            :data-slot-hour="hour"
          >
            <button
              type="button"
              data-slot-button
              class="hover:bg-surface-50/60 absolute inset-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
              :aria-label="`${formatAgendaDate(day)}, ${formatHour(hour)}`"
              :tabindex="row * visibleDays.length + column === currentSlot ? 0 : -1"
              @focus="focusedSlot = row * visibleDays.length + column"
              @click="() => handleSlotClick(day.toString(), hour)"
              @keydown="(event) => navigateSlots(event, visibleDays.length)"
            />

            <div
              v-if="nowOffsetPercent(day, hour) !== null"
              class="pointer-events-none absolute inset-x-0 z-10 flex items-center"
              :style="{ top: `${nowOffsetPercent(day, hour)}%` }"
              data-now-indicator
            >
              <span class="bg-danger -ms-1 size-2 shrink-0 rounded-full" />
              <span class="bg-danger h-0.5 flex-1" />
            </div>

            <div class="pointer-events-none relative flex flex-col gap-1">
              <div
                v-for="item in eventsAt(day.toString(), hour)"
                :key="item.id"
                class="group/event pointer-events-auto relative"
              >
                <button
                  type="button"
                  :style="[toneStyle(item.color ?? 'primary'), eventHeightStyle(item)]"
                  class="flex min-h-12 w-full [-webkit-touch-callout:none] flex-col justify-start rounded-(--ui-radius-sm) border px-2 py-1 pb-2.5 text-start transition-shadow select-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
                  :class="[
                    colorClasses[item.color ?? 'primary'],
                    (drag?.active && drag.event.id === item.id) || dropping?.event.id === item.id
                      ? 'border-(--tone)/55 bg-(--soft)/55 border-dashed shadow-none'
                      : [
                          'border-(--tone)/35 bg-(--soft) text-(--ink) hover:shadow-1',
                          props.draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                        ],
                    resize?.event.id === item.id ? 'ring-primary ring-2' : ''
                  ]"
                  :data-scheduler-event="item.id"
                  @click="() => handleEventClick(item)"
                  @pointerdown.stop="(event) => handleEventPointerDown(event, item)"
                  @touchmove="keepStill"
                  @keydown="(event) => handleEventKeydown(event, item)"
                >
                  <span
                    class="block w-full truncate text-xs font-semibold"
                    :class="
                      (drag?.active && drag.event.id === item.id) || dropping?.event.id === item.id
                        ? 'invisible'
                        : ''
                    "
                  >
                    {{ item.title }}
                  </span>
                  <span
                    class="block w-full truncate text-[11px] opacity-85 tabular-nums"
                    :class="
                      (drag?.active && drag.event.id === item.id) || dropping?.event.id === item.id
                        ? 'invisible'
                        : ''
                    "
                  >
                    {{ formatHour(item.startHour) }}–{{
                      formatHour(item.startHour + (item.durationHours ?? 1))
                    }}
                  </span>
                </button>

                <div
                  v-if="props.resizable && !(drag?.active && drag.event.id === item.id)"
                  class="absolute inset-x-1 bottom-0.5 flex h-2 touch-none cursor-ns-resize items-center justify-center rounded-full opacity-0 transition-opacity group-hover/event:opacity-100 hover:opacity-100"
                  :title="schedulerText?.resize ?? 'Drag to resize duration'"
                  :data-resize-handle="item.id"
                  @pointerdown="(event) => handleResizePointerDown(event, item)"
                  @click.stop
                >
                  <span class="bg-fg/35 h-0.5 w-6 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </tact-scroll-block>

    <tact-scroll-block
      v-else-if="viewModel === 'month'"
      orientation="both"
      type="hover"
      class="max-h-96"
    >
      <div class="pe-3 pb-2.5">
        <scheduler-month-view
          :anchor-date="anchorDate"
          :today-date="todayDate"
          :locale="activeLocale"
          :time-zone="timeZone"
          :events-by-date="eventsByDate"
          @select-day="handleMonthDayClick"
          @show-day="handleShowDay"
          @select-event="handleEventClick"
        />
      </div>
    </tact-scroll-block>

    <tact-scroll-block
      v-else-if="viewModel === 'timeline'"
      orientation="both"
      type="hover"
      class="max-h-96"
    >
      <div class="pe-3 pb-2.5">
        <scheduler-timeline-view
          :anchor-date="anchorDate"
          :today-date="todayDate"
          :hours="hours"
          :resources="props.resources"
          :events="displayedEvents"
          :show-now-indicator="props.showNowIndicator"
          :now-hour-decimal="effectiveNowHour"
          @select-slot="handleTimelineSlotClick"
          @select-event="handleEventClick"
        />
      </div>
    </tact-scroll-block>

    <tact-scroll-block
      v-else
      orientation="vertical"
      type="hover"
      class="max-h-96"
    >
      <div
        v-if="agendaGroups.length"
        class="divide-border-100 divide-y p-3 pe-4"
      >
        <div
          v-for="group in agendaGroups"
          :key="group.iso"
          class="py-3 first:pt-1 last:pb-1"
        >
          <div class="mb-2 flex items-center gap-2">
            <h4 class="text-fg text-xs font-semibold capitalize">
              {{ formatAgendaDate(group.day) }}
            </h4>
            <tact-status-badge
              v-if="group.isToday"
              size="xxs"
              color="primary"
              variant="soft"
              :label="todayLabel"
            />
          </div>

          <div class="space-y-1.5">
            <button
              v-for="item in group.events"
              :key="item.id"
              type="button"
              :style="toneStyle(item.color ?? 'primary')"
              class="border-border-200 bg-surface hover:border-primary/40 flex w-full cursor-pointer items-center justify-between gap-3 rounded-(--ui-radius-md) border px-3 py-2 text-start transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
              :class="colorClasses[item.color ?? 'primary']"
              :data-scheduler-event="item.id"
              @click="() => handleEventClick(item)"
            >
              <div class="flex min-w-0 items-center gap-2.5">
                <span
                  class="size-2.5 shrink-0 rounded-full bg-(--tone)"
                  aria-hidden="true"
                />
                <div class="min-w-0">
                  <p class="text-fg truncate text-sm font-medium">
                    {{ item.title }}
                  </p>
                  <p
                    v-if="item.location"
                    class="text-fg-500 flex items-center gap-1 text-xs"
                  >
                    <map-pin
                      class="size-3 shrink-0"
                      aria-hidden="true"
                    />
                    <span class="truncate">{{ item.location }}</span>
                  </p>
                </div>
              </div>

              <span
                class="text-fg-500 inline-flex shrink-0 items-center gap-1 text-xs tabular-nums"
              >
                <clock
                  class="size-3.5"
                  aria-hidden="true"
                />
                {{ formatHour(item.startHour) }}–{{
                  formatHour(item.startHour + (item.durationHours ?? 1))
                }}
              </span>
            </button>
          </div>
        </div>
      </div>

      <div
        v-else
        class="text-fg-500 flex flex-col items-center justify-center gap-2 py-12 text-center text-sm"
      >
        <calendar-days
          class="text-fg-400 size-6"
          aria-hidden="true"
        />
        <span>{{ schedulerText?.emptyPeriod ?? "No events scheduled for this period." }}</span>
      </div>
    </tact-scroll-block>

    <scheduler-event-dialog
      v-model="dialogOpen"
      :default-date="draftDate || anchorDate.toString()"
      :default-hour="draftHour"
      :default-resource-id="draftResourceId"
      :hours="hours"
      :resources="props.resources"
      :event="editingEvent"
      @create="handleCreateEvent"
      @update="handleUpdateEvent"
      @delete="handleDeleteEvent"
    />

    <!-- Not on the server: hydrating a teleport to `body` can remove the whole app from the page -->
    <teleport
      v-if="drag?.active || dropping"
      :to="portalTarget ?? 'body'"
    >
      <div
        v-if="drag?.active"
        class="pointer-events-none fixed top-0 left-0 z-(--ui-z-popover)"
        :style="{
          width: `${drag.width}px`,
          transform:
            props.dragEffect === 'smooth'
              ? `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${tilt.toFixed(2)}deg)`
              : `translate3d(${drag.x}px, ${drag.y}px, 0)`
        }"
      >
        <div
          :style="toneStyle(drag.event.color ?? 'primary')"
          class="min-h-12 rounded-(--ui-radius-sm) border bg-(--soft) px-2 py-1 text-start text-(--ink)"
          :class="[
            colorClasses[drag.event.color ?? 'primary'],
            props.dragEffect === 'smooth'
              ? 'shadow-3 ring-primary/20 scale-[1.03] border-(--tone)/60 ring-2'
              : 'shadow-1 border-(--tone)/35 opacity-80'
          ]"
        >
          <span class="block truncate text-xs font-semibold">
            {{ drag.event.title }}
          </span>
          <span class="block truncate text-[11px] opacity-85 tabular-nums">
            {{ formatHour(drag.currentHour) }}–{{
              formatHour(drag.currentHour + (drag.event.durationHours ?? 1))
            }}
          </span>
        </div>
      </div>

      <div
        v-else-if="dropping"
        ref="droppingOverlayRef"
        class="pointer-events-none fixed top-0 left-0 z-(--ui-z-popover) will-change-transform"
        :style="{
          width: `${dropping.width}px`,
          transform: `translate3d(${dropping.fromX}px, ${dropping.fromY}px, 0) rotate(${dropping.fromTilt.toFixed(2)}deg) scale(1.03)`
        }"
        data-scheduler-settling
      >
        <div
          :style="toneStyle(dropping.event.color ?? 'primary')"
          class="min-h-12 rounded-(--ui-radius-sm) border border-(--tone)/45 bg-(--soft) px-2 py-1 text-start text-(--ink) shadow-2"
          :class="colorClasses[dropping.event.color ?? 'primary']"
        >
          <span class="block truncate text-xs font-semibold">
            {{ dropping.event.title }}
          </span>
          <span class="block truncate text-[11px] opacity-85 tabular-nums">
            {{ formatHour(dropping.displayHour) }}–{{
              formatHour(dropping.displayHour + (dropping.event.durationHours ?? 1))
            }}
          </span>
        </div>
      </div>
    </teleport>
  </div>
</template>
