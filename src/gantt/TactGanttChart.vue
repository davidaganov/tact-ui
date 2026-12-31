<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue"
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronRight,
  Diamond,
  Flame,
  Loader2,
  X
} from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactIcon from "../components/ui/TactIcon.vue"
import TactScrollBlock from "../components/ui/TactScrollBlock.vue"
import { cn } from "../lib/cn"
import type { UiParts } from "../types"
import {
  addCalendarDays,
  buildScaleTicks,
  dateToDayNumber,
  diffCalendarDays,
  SCALE_DAY_WIDTH,
  todayIso
} from "./calendar"
import { useGanttLabels } from "./config"
import {
  buildDependencyPath,
  computeCriticalPath,
  computeVisibleRows,
  validateTaskChange
} from "./graph"
import type {
  GanttDependency,
  GanttDependencyViolation,
  GanttScale,
  GanttTask,
  GanttTaskChangePayload,
  GanttTaskColor
} from "./types"

const HEADER_HEIGHT = 56
const OVERSCAN_ROWS = 6

const BAR_COLOR_CLASS: Record<GanttTaskColor, string> = {
  primary: "bg-primary-100 border-primary text-fg",
  secondary: "bg-surface-100 border-secondary text-fg",
  success: "bg-success-light border-success text-fg",
  warning: "bg-warning-50 border-warning text-fg",
  danger: "bg-danger-light border-danger text-fg",
  info: "bg-info-50 border-info text-fg"
}

const PROGRESS_COLOR_CLASS: Record<GanttTaskColor, string> = {
  primary: "bg-primary/45",
  secondary: "bg-secondary/45",
  success: "bg-success/45",
  warning: "bg-warning/50",
  danger: "bg-danger/45",
  info: "bg-info/45"
}

const props = withDefaults(
  defineProps<{
    tasks?: GanttTask[]
    dependencies?: GanttDependency[]
    title?: string
    timeZone?: string
    todayDate?: string
    height?: string | number
    rowHeight?: number
    sidebarWidth?: number
    showToolbar?: boolean
    showToday?: boolean
    showDependencies?: boolean
    showCriticalPath?: boolean
    readonly?: boolean
    disabled?: boolean
    loading?: boolean
    ui?: UiParts<"GanttChart">
  }>(),
  {
    tasks: () => [],
    dependencies: () => [],
    title: undefined,
    timeZone: undefined,
    todayDate: undefined,
    height: "520px",
    rowHeight: 40,
    sidebarWidth: 220,
    showToolbar: true,
    showToday: true,
    showDependencies: true,
    showCriticalPath: true,
    readonly: false,
    disabled: false,
    loading: false,
    ui: undefined
  }
)

const scale = defineModel<GanttScale>("scale", { default: "day" })
const expandedIds = defineModel<string[]>("expandedIds", { default: () => [] })

const emit = defineEmits<{
  taskChange: [payload: GanttTaskChangePayload]
  select: [task: GanttTask]
  reject: [violation: GanttDependencyViolation]
}>()

const labels = useGanttLabels()

const scrollBlockRef = ref<InstanceType<typeof TactScrollBlock> | null>(null)
const getScrollEl = () => scrollBlockRef.value?.contentElement() ?? null
const scrollTop = ref(0)
const viewportHeight = ref(440)
const selectedId = ref<string | null>(null)
const criticalVisible = ref(props.showCriticalPath)
const violationNotice = ref<string | null>(null)
const dragPreview = ref<{
  taskId: string
  mode: "drag" | "resize-start" | "resize-end"
  start: string
  endExclusive: string
  originX: number
  initialStart: string
  initialEndExclusive: string
} | null>(null)

let resizeObserver: ResizeObserver | null = null

const expandedSet = computed(() => new Set(expandedIds.value))
const visibleRows = computed(() => computeVisibleRows(props.tasks, expandedSet.value))
const cpm = computed(() => computeCriticalPath(props.tasks, props.dependencies))
const effectiveTodayIso = computed(() => props.todayDate ?? todayIso(props.timeZone))
const todayDay = computed(() => dateToDayNumber(effectiveTodayIso.value))
const dayWidth = computed(() => SCALE_DAY_WIDTH[scale.value])
const resolvedHeight = computed(() =>
  typeof props.height === "number" ? `${props.height}px` : props.height
)
const canEdit = computed(() => !props.readonly && !props.disabled && !props.loading)

const timelineBounds = computed(() => {
  if (!props.tasks.length) {
    return { startDay: todayDay.value - 7, endDay: todayDay.value + 21 }
  }
  let minDay = Number.POSITIVE_INFINITY
  let maxDay = Number.NEGATIVE_INFINITY
  for (const task of props.tasks) {
    const s = dateToDayNumber(task.start)
    const e = task.milestone ? s : Math.max(s, dateToDayNumber(task.endExclusive))
    if (s < minDay) minDay = s
    if (e > maxDay) maxDay = e
  }
  const padBefore = scale.value === "day" ? 1 : scale.value === "week" ? 2 : 7
  const padAfter = scale.value === "day" ? 6 : scale.value === "week" ? 10 : 21
  return { startDay: minDay - padBefore, endDay: Math.max(minDay + 14, maxDay + padAfter) }
})

const totalDays = computed(() => timelineBounds.value.endDay - timelineBounds.value.startDay)
const timelineWidth = computed(() => Math.max(480, Math.round(totalDays.value * dayWidth.value)))
const totalRowsHeight = computed(() => visibleRows.value.length * props.rowHeight)

const ticks = computed(() =>
  buildScaleTicks(timelineBounds.value.startDay, timelineBounds.value.endDay, scale.value)
)

const startRowIndex = computed(() =>
  Math.max(0, Math.floor(scrollTop.value / props.rowHeight) - OVERSCAN_ROWS)
)
const endRowIndex = computed(() =>
  Math.min(
    visibleRows.value.length,
    Math.ceil((scrollTop.value + viewportHeight.value) / props.rowHeight) + OVERSCAN_ROWS
  )
)
const virtualRows = computed(() => visibleRows.value.slice(startRowIndex.value, endRowIndex.value))

const rowIndexById = computed(() => {
  const map = new Map<string, number>()
  visibleRows.value.forEach((row, index) => map.set(row.task.id, index))
  return map
})

const todayOffsetPx = computed(() => {
  const { startDay, endDay } = timelineBounds.value
  if (todayDay.value < startDay || todayDay.value > endDay) return null
  return (todayDay.value - startDay) * dayWidth.value
})

const barGeometry = (task: GanttTask, effectiveStart: string, effectiveEndExclusive: string) => {
  const preview = dragPreview.value?.taskId === task.id ? dragPreview.value : null
  const startIso = preview ? preview.start : effectiveStart
  const endIso = preview ? preview.endExclusive : effectiveEndExclusive
  const startDay = dateToDayNumber(startIso)
  const endDay = task.milestone ? startDay : Math.max(startDay, dateToDayNumber(endIso))
  const left = (startDay - timelineBounds.value.startDay) * dayWidth.value
  const spanDays = Math.max(0, endDay - startDay)
  const width = task.milestone ? 16 : Math.max(12, spanDays * dayWidth.value)
  return { left, width, startIso, endIso, spanDays }
}

const virtualRowsWithGeo = computed(() =>
  virtualRows.value.map((row) => ({
    row,
    geo: barGeometry(row.task, row.effectiveStart, row.effectiveEndExclusive)
  }))
)

const arrowPaths = computed(() => {
  if (!props.showDependencies || !props.dependencies.length) return []
  const rowMap = new Map(visibleRows.value.map((r) => [r.task.id, r]))
  const minIdx = Math.max(0, startRowIndex.value - 20)
  const maxIdx = Math.min(visibleRows.value.length - 1, endRowIndex.value + 20)

  const list: { id: string; d: string; critical: boolean }[] = []
  for (const dep of props.dependencies) {
    const fromIdx = rowIndexById.value.get(dep.fromId)
    const toIdx = rowIndexById.value.get(dep.toId)
    if (fromIdx === undefined || toIdx === undefined) continue
    if (Math.max(fromIdx, toIdx) < minIdx || Math.min(fromIdx, toIdx) > maxIdx) continue

    const fromRow = rowMap.get(dep.fromId)!
    const toRow = rowMap.get(dep.toId)!
    const fromGeo = barGeometry(fromRow.task, fromRow.effectiveStart, fromRow.effectiveEndExclusive)
    const toGeo = barGeometry(toRow.task, toRow.effectiveStart, toRow.effectiveEndExclusive)

    const fromX =
      dep.type === "SS"
        ? fromGeo.left
        : fromRow.task.milestone
          ? fromGeo.left + 8
          : fromGeo.left + fromGeo.width
    const toX =
      dep.type === "FF"
        ? toRow.task.milestone
          ? toGeo.left + 8
          : toGeo.left + toGeo.width
        : toGeo.left
    const fromY = fromIdx * props.rowHeight + props.rowHeight / 2
    const toY = toIdx * props.rowHeight + props.rowHeight / 2

    const isCritical =
      criticalVisible.value &&
      !cpm.value.hasCycle &&
      cpm.value.criticalIds.has(dep.fromId) &&
      cpm.value.criticalIds.has(dep.toId)

    list.push({
      id: dep.id,
      d: buildDependencyPath(fromX, fromY, toX, toY, dep.type),
      critical: isCritical
    })
  }
  return list
})

const scaleOptions = computed<{ value: GanttScale; label: string }[]>(() => [
  { value: "day", label: labels.value.scaleDay },
  { value: "week", label: labels.value.scaleWeek },
  { value: "month", label: labels.value.scaleMonth },
  { value: "quarter", label: labels.value.scaleQuarter }
])

const commitTaskUpdate = (
  task: GanttTask,
  nextStart: string,
  nextEndExclusive: string,
  reason: GanttTaskChangePayload["reason"]
) => {
  if (nextStart === task.start && nextEndExclusive === task.endExclusive) return
  const candidate: GanttTask = {
    ...task,
    start: nextStart,
    endExclusive: task.milestone ? nextStart : nextEndExclusive
  }
  const violations = validateTaskChange(candidate, props.tasks, props.dependencies)
  if (violations.length > 0) {
    const first = violations[0]!
    violationNotice.value = `${labels.value.dependencyViolation}: ${first.message}`
    emit("reject", first)
    return
  }
  violationNotice.value = null
  emit("taskChange", { task: candidate, previous: task, reason })
}

const handleToggleExpand = (taskId: string) => {
  const next = new Set(expandedIds.value)
  if (next.has(taskId)) next.delete(taskId)
  else next.add(taskId)
  expandedIds.value = [...next]
}

const handleSelectTask = (task: GanttTask) => {
  selectedId.value = task.id
  emit("select", task)
}

const setScalePreserveCenter = async (nextScale: GanttScale) => {
  if (nextScale === scale.value) return
  const el = getScrollEl()
  let centerDay = todayDay.value
  if (el) {
    const visibleTimelineW = Math.max(0, el.clientWidth - props.sidebarWidth)
    const centerPx = el.scrollLeft + visibleTimelineW / 2
    centerDay = timelineBounds.value.startDay + centerPx / dayWidth.value
  }
  scale.value = nextScale
  await nextTick()
  const nextEl = getScrollEl()
  if (nextEl) {
    const visibleTimelineW = Math.max(0, nextEl.clientWidth - props.sidebarWidth)
    const nextCenterPx = (centerDay - timelineBounds.value.startDay) * SCALE_DAY_WIDTH[nextScale]
    nextEl.scrollLeft = Math.max(0, nextCenterPx - visibleTimelineW / 2)
  }
}

const scrollToToday = () => {
  const el = getScrollEl()
  if (!el || todayOffsetPx.value === null) return
  const visibleTimelineW = Math.max(0, el.clientWidth - props.sidebarWidth)
  el.scrollLeft = Math.max(0, todayOffsetPx.value - visibleTimelineW / 2)
}

const startBarInteraction = (
  event: PointerEvent,
  task: GanttTask,
  mode: "drag" | "resize-start" | "resize-end",
  isSummary: boolean
) => {
  if (!canEdit.value || task.readonly || isSummary) return
  event.stopPropagation()
  event.preventDefault()
  selectedId.value = task.id
  dragPreview.value = {
    taskId: task.id,
    mode,
    start: task.start,
    endExclusive: task.milestone ? task.start : task.endExclusive,
    originX: event.clientX,
    initialStart: task.start,
    initialEndExclusive: task.milestone ? task.start : task.endExclusive
  }
  window.addEventListener("pointermove", handleWindowPointerMove)
  window.addEventListener("pointerup", handleWindowPointerUp)
}

const handleWindowPointerMove = (event: PointerEvent) => {
  const state = dragPreview.value
  if (!state) return
  const deltaDays = Math.round((event.clientX - state.originX) / dayWidth.value)
  if (state.mode === "drag") {
    state.start = addCalendarDays(state.initialStart, deltaDays)
    state.endExclusive = addCalendarDays(state.initialEndExclusive, deltaDays)
  } else if (state.mode === "resize-start") {
    const candidate = addCalendarDays(state.initialStart, deltaDays)
    if (diffCalendarDays(candidate, state.initialEndExclusive) >= 1) {
      state.start = candidate
    }
  } else if (state.mode === "resize-end") {
    const candidate = addCalendarDays(state.initialEndExclusive, deltaDays)
    if (diffCalendarDays(state.initialStart, candidate) >= 1) {
      state.endExclusive = candidate
    }
  }
}

const handleWindowPointerUp = () => {
  window.removeEventListener("pointermove", handleWindowPointerMove)
  window.removeEventListener("pointerup", handleWindowPointerUp)
  const state = dragPreview.value
  dragPreview.value = null
  if (!state) return
  const task = props.tasks.find((t) => t.id === state.taskId)
  if (task) commitTaskUpdate(task, state.start, state.endExclusive, state.mode)
}

const handleBarKeydown = (event: KeyboardEvent, task: GanttTask, isSummary: boolean) => {
  if (!canEdit.value || task.readonly || isSummary) return
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return
  event.preventDefault()
  const delta = event.key === "ArrowRight" ? 1 : -1
  if (event.shiftKey && !task.milestone) {
    const nextEnd = addCalendarDays(task.endExclusive, delta)
    if (diffCalendarDays(task.start, nextEnd) >= 1) {
      commitTaskUpdate(task, task.start, nextEnd, "keyboard")
    }
  } else {
    commitTaskUpdate(
      task,
      addCalendarDays(task.start, delta),
      addCalendarDays(task.milestone ? task.start : task.endExclusive, delta),
      "keyboard"
    )
  }
}

const handleScroll = () => {
  const el = getScrollEl()
  if (el) scrollTop.value = el.scrollTop
}

watch(
  () => props.showCriticalPath,
  (val) => {
    criticalVisible.value = val
  }
)

defineExpose({
  scrollToToday,
  setScale: setScalePreserveCenter
})

let boundScrollEl: HTMLElement | null = null

const bindViewport = () => {
  const el = getScrollEl()
  if (el === boundScrollEl) return
  if (boundScrollEl) {
    boundScrollEl.removeEventListener("scroll", handleScroll)
    resizeObserver?.disconnect()
    resizeObserver = null
  }
  boundScrollEl = el
  if (!el) return
  el.addEventListener("scroll", handleScroll, { passive: true })
  const syncSize = () => {
    viewportHeight.value = Math.max(160, el.clientHeight - HEADER_HEIGHT)
  }
  syncSize()
  if (typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(syncSize)
    resizeObserver.observe(el)
  }
}

onMounted(() => {
  void nextTick(bindViewport)
})

watch(
  () => [props.loading, props.tasks.length],
  () => {
    void nextTick(bindViewport)
  }
)

onBeforeUnmount(() => {
  window.removeEventListener("pointermove", handleWindowPointerMove)
  window.removeEventListener("pointerup", handleWindowPointerUp)
  if (boundScrollEl) boundScrollEl.removeEventListener("scroll", handleScroll)
  boundScrollEl = null
  resizeObserver?.disconnect()
  resizeObserver = null
})
</script>

<template>
  <div
    role="region"
    data-ui-gantt
    :aria-label="props.title ?? labels.chart"
    :data-disabled="props.disabled || undefined"
    :data-readonly="props.readonly || undefined"
    :style="{ height: resolvedHeight }"
    :class="
      cn(
        'ui-panel flex w-full min-w-0 flex-col overflow-hidden rounded-(--ui-card-radius) text-fg',
        props.disabled && 'opacity-60',
        props.ui?.root
      )
    "
  >
    <div
      v-if="props.showToolbar"
      :class="
        cn(
          'flex flex-wrap items-center justify-between gap-2 border-b border-border-200 bg-surface px-3 py-2',
          props.ui?.toolbar
        )
      "
    >
      <div class="flex flex-wrap items-center gap-1">
        <tact-button
          v-for="opt in scaleOptions"
          :key="opt.value"
          size="xs"
          :variant="scale === opt.value ? 'soft' : 'ghost'"
          :disabled="props.disabled || props.loading"
          @click="() => setScalePreserveCenter(opt.value)"
        >
          {{ opt.label }}
        </tact-button>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <tact-button
          v-if="props.showToday"
          size="xs"
          variant="ghost"
          :prepend-icon="Calendar"
          :disabled="props.disabled || props.loading || todayOffsetPx === null"
          @click="scrollToToday"
        >
          {{ labels.today }}
        </tact-button>

        <tact-button
          v-if="props.showCriticalPath"
          size="xs"
          :variant="criticalVisible ? 'soft' : 'ghost'"
          :prepend-icon="Flame"
          :disabled="props.disabled || props.loading || cpm.hasCycle"
          @click="criticalVisible = !criticalVisible"
        >
          {{ labels.criticalPath }}
        </tact-button>
      </div>
    </div>

    <div
      v-if="cpm.hasCycle"
      role="alert"
      class="flex items-center gap-2 border-b border-warning/30 bg-warning/10 px-3 py-1.5 text-xs text-fg"
    >
      <tact-icon
        :icon="AlertTriangle"
        :size="14"
      />
      <span>{{ labels.cycleWarning }}</span>
    </div>

    <div
      v-if="violationNotice"
      role="alert"
      class="flex items-center justify-between gap-2 border-b border-danger/30 bg-danger/10 px-3 py-1.5 text-xs text-danger-ink"
    >
      <div class="flex items-center gap-2">
        <tact-icon
          :icon="AlertTriangle"
          :size="14"
        />
        <span>{{ violationNotice }}</span>
      </div>
      <tact-button
        size="xs"
        variant="ghost"
        icon
        :aria-label="labels.chart"
        @click="violationNotice = null"
      >
        <tact-icon
          :icon="X"
          :size="13"
        />
      </tact-button>
    </div>

    <div
      v-if="props.loading"
      class="flex flex-1 items-center justify-center bg-surface-100"
      aria-busy="true"
    >
      <tact-icon
        class="animate-spin text-primary"
        :icon="Loader2"
        :size="24"
      />
    </div>

    <div
      v-else-if="props.tasks.length === 0"
      class="flex flex-1 flex-col items-center justify-center gap-2 bg-surface-100 p-6 text-sm text-fg-500"
    >
      <tact-icon
        :icon="Calendar"
        :size="24"
      />
      <span>{{ labels.empty }}</span>
    </div>

    <tact-scroll-block
      v-else
      ref="scrollBlockRef"
      orientation="both"
      type="auto"
      class="min-h-0 flex-1"
      viewport-class="outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40"
    >
      <div
        class="relative"
        :style="{
          width: `${props.sidebarWidth + timelineWidth}px`,
          height: `${HEADER_HEIGHT + totalRowsHeight}px`
        }"
      >
        <!-- Sticky top header -->
        <div
          class="sticky top-0 z-30 flex border-b border-border-200 bg-surface"
          :style="{ height: `${HEADER_HEIGHT}px` }"
        >
          <div
            class="sticky left-0 z-40 flex shrink-0 items-center border-r border-border-200 bg-surface px-3 text-xs font-semibold text-fg-700"
            :style="{ width: `${props.sidebarWidth}px` }"
          >
            {{ labels.taskColumn }}
          </div>

          <div
            class="relative flex flex-col"
            :style="{ width: `${timelineWidth}px` }"
          >
            <div class="flex min-h-(--ui-control-h-xs) border-b border-border-200">
              <div
                v-for="group in ticks.top"
                :key="group.key"
                class="flex shrink-0 items-center overflow-hidden border-r border-border-200 px-2 text-xs font-medium text-fg-700"
                :style="{ width: `${group.spanDays * dayWidth}px` }"
              >
                <span class="truncate">{{ group.label }}</span>
              </div>
            </div>
            <div class="flex min-h-(--ui-control-h-xs)">
              <div
                v-for="tick in ticks.bottom"
                :key="tick.key"
                class="flex shrink-0 items-center justify-center overflow-hidden border-r border-border-100 text-[11px] font-mono tabular-nums text-fg-500"
                :class="tick.isWeekend && 'bg-surface-100/70'"
                :style="{ width: `${tick.spanDays * dayWidth}px` }"
              >
                <span class="truncate">{{ tick.label }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Body: sidebar + timeline in one vertical scroll plane -->
        <div
          class="relative flex"
          :style="{ height: `${totalRowsHeight}px` }"
        >
          <!-- Sticky left task tree -->
          <div
            :class="
              cn(
                'sticky left-0 z-20 shrink-0 border-r border-border-200 bg-surface',
                props.ui?.sidebar
              )
            "
            :style="{ width: `${props.sidebarWidth}px`, height: `${totalRowsHeight}px` }"
          >
            <div
              v-for="row in virtualRows"
              :key="row.task.id"
              :data-gantt-row="row.task.id"
              :style="{
                height: `${props.rowHeight}px`,
                transform: `translateY(${row.index * props.rowHeight}px)`
              }"
              :class="
                cn(
                  'absolute inset-x-0 top-0 flex items-center gap-1 border-b border-border-100 px-2 text-xs transition-colors',
                  selectedId === row.task.id ? 'bg-primary-50/70' : 'hover:bg-surface-50',
                  props.ui?.row
                )
              "
              @click="() => handleSelectTask(row.task)"
            >
              <span
                class="shrink-0"
                :style="{ width: `${row.depth * 14}px` }"
              />
              <button
                v-if="row.hasChildren"
                type="button"
                class="flex size-5 shrink-0 items-center justify-center rounded-(--ui-radius-xs) text-fg-500 hover:bg-surface-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                :aria-label="row.expanded ? labels.collapseGroup : labels.expandGroup"
                :aria-expanded="row.expanded"
                @click.stop="() => handleToggleExpand(row.task.id)"
              >
                <tact-icon
                  :icon="row.expanded ? ChevronDown : ChevronRight"
                  :size="14"
                />
              </button>
              <span
                v-else
                class="size-5 shrink-0"
              />
              <span
                class="min-w-0 flex-1 truncate"
                :class="row.isSummary ? 'font-semibold text-fg' : 'text-fg'"
              >
                {{ row.task.title }}
              </span>
              <span class="shrink-0 font-mono text-[11px] tabular-nums text-fg-500">
                <span
                  v-if="row.task.milestone"
                  aria-hidden="true"
                  class="inline-block size-2 rotate-45 rounded-[1px] bg-fg-500"
                />
                <template v-else>
                  {{
                    `${diffCalendarDays(row.effectiveStart, row.effectiveEndExclusive)}${labels.daysUnit}`
                  }}
                </template>
              </span>
            </div>
          </div>

          <!-- Timeline grid, today line, SVG arrows, virtualized bars -->
          <div
            :class="cn('relative overflow-hidden bg-surface', props.ui?.timeline)"
            :style="{ width: `${timelineWidth}px`, height: `${totalRowsHeight}px` }"
          >
            <!-- Grid lines -->
            <div
              v-for="tick in ticks.bottom"
              :key="`grid-${tick.key}`"
              class="pointer-events-none absolute top-0 bottom-0 border-r border-border-100/70"
              :class="tick.isWeekend && 'bg-surface-100/50'"
              :style="{
                left: `${(tick.startDay - timelineBounds.startDay) * dayWidth}px`,
                width: `${tick.spanDays * dayWidth}px`
              }"
            />

            <!-- Today vertical marker -->
            <div
              v-if="props.showToday && todayOffsetPx !== null"
              data-gantt-today
              class="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-danger"
              :style="{ left: `${todayOffsetPx}px` }"
            />

            <!-- Dependency SVG arrows -->
            <svg
              v-if="arrowPaths.length > 0"
              aria-hidden="true"
              class="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
            >
              <defs>
                <marker
                  id="tact-gantt-arrow"
                  viewBox="0 0 8 8"
                  refX="7"
                  refY="4"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path
                    d="M 0 1 L 7 4 L 0 7 z"
                    class="fill-fg-500"
                  />
                </marker>
                <marker
                  id="tact-gantt-arrow-critical"
                  viewBox="0 0 8 8"
                  refX="7"
                  refY="4"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto"
                >
                  <path
                    d="M 0 1 L 7 4 L 0 7 z"
                    class="fill-danger"
                  />
                </marker>
              </defs>
              <path
                v-for="arrow in arrowPaths"
                :key="arrow.id"
                :data-gantt-dep="arrow.id"
                :d="arrow.d"
                fill="none"
                stroke-width="1.5"
                :class="arrow.critical ? 'stroke-danger' : 'stroke-fg-500/70'"
                :marker-end="
                  arrow.critical ? 'url(#tact-gantt-arrow-critical)' : 'url(#tact-gantt-arrow)'
                "
              />
            </svg>

            <!-- Virtualized task bars -->
            <div
              v-for="{ row, geo } in virtualRowsWithGeo"
              :key="`bar-row-${row.task.id}`"
              :style="{
                height: `${props.rowHeight}px`,
                transform: `translateY(${row.index * props.rowHeight}px)`
              }"
              class="absolute inset-x-0 top-0 z-20 border-b border-border-100"
            >
              <!-- Milestone diamond -->
              <button
                v-if="row.task.milestone"
                type="button"
                :data-gantt-bar="row.task.id"
                :data-critical="
                  criticalVisible && !cpm.hasCycle && cpm.criticalIds.has(row.task.id)
                    ? 'true'
                    : undefined
                "
                :aria-label="`${row.task.title} (${labels.milestone}, ${geo.startIso})`"
                :style="{ left: `${geo.left - 8}px`, top: `${(props.rowHeight - 20) / 2}px` }"
                class="absolute z-20 flex size-5 items-center justify-center rounded-(--ui-radius-xs) outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
                :class="
                  criticalVisible && !cpm.hasCycle && cpm.criticalIds.has(row.task.id)
                    ? 'text-danger-ink'
                    : 'text-primary'
                "
                @pointerdown="(e) => startBarInteraction(e, row.task, 'drag', row.isSummary)"
                @keydown="(e) => handleBarKeydown(e, row.task, row.isSummary)"
              >
                <tact-icon
                  :icon="Diamond"
                  :size="16"
                  class="fill-current"
                />
              </button>

              <!-- Regular or summary bar -->
              <div
                v-else
                role="button"
                tabindex="0"
                :data-gantt-bar="row.task.id"
                :data-summary="row.isSummary || undefined"
                :data-critical="
                  criticalVisible && !cpm.hasCycle && cpm.criticalIds.has(row.task.id)
                    ? 'true'
                    : undefined
                "
                :aria-label="`${row.task.title}: ${geo.startIso} — ${geo.endIso}`"
                :style="{
                  left: `${geo.left}px`,
                  width: `${geo.width}px`,
                  top: `${Math.max(4, (props.rowHeight - 26) / 2)}px`,
                  height: '26px'
                }"
                :class="
                  cn(
                    'group absolute z-20 flex select-none items-center overflow-hidden rounded-(--ui-radius) border text-xs outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
                    canEdit && !row.task.readonly && !row.isSummary
                      ? 'cursor-grab active:cursor-grabbing'
                      : 'cursor-default',
                    BAR_COLOR_CLASS[row.task.color ?? 'primary'],
                    criticalVisible &&
                      !cpm.hasCycle &&
                      cpm.criticalIds.has(row.task.id) &&
                      'ring-1 ring-danger border-danger',
                    dragPreview?.taskId === row.task.id && 'opacity-80 shadow-2',
                    props.ui?.bar
                  )
                "
                @click="() => handleSelectTask(row.task)"
                @pointerdown="(e) => startBarInteraction(e, row.task, 'drag', row.isSummary)"
                @keydown="(e) => handleBarKeydown(e, row.task, row.isSummary)"
              >
                <div
                  class="pointer-events-none absolute bottom-0 left-0 h-1"
                  :class="PROGRESS_COLOR_CLASS[row.task.color ?? 'primary']"
                  :style="{ width: `${row.effectiveProgress}%` }"
                />

                <span
                  v-if="canEdit && !row.task.readonly && !row.isSummary"
                  role="separator"
                  :aria-label="labels.resizeStart"
                  class="absolute inset-y-0 left-0 z-10 w-2 cursor-ew-resize hover:bg-primary/40"
                  @pointerdown.stop="
                    (e) => startBarInteraction(e, row.task, 'resize-start', row.isSummary)
                  "
                />

                <span class="relative z-10 truncate px-2 text-[11px] font-medium">
                  {{ row.task.title }}
                </span>

                <span
                  v-if="canEdit && !row.task.readonly && !row.isSummary"
                  role="separator"
                  :aria-label="labels.resizeEnd"
                  class="absolute inset-y-0 right-0 z-10 w-2 cursor-ew-resize hover:bg-primary/40"
                  @pointerdown.stop="
                    (e) => startBarInteraction(e, row.task, 'resize-end', row.isSummary)
                  "
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </tact-scroll-block>
  </div>
</template>
