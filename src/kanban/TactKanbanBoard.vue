<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue"
import {
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus
} from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactDropdown from "../components/ui/TactDropdown.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactScrollBlock from "../components/ui/TactScrollBlock.vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"
import {
  animateCapturedHeights,
  animateCapturedPositions,
  captureHeights,
  captureRectsByKey
} from "../lib/animateHeight"
import { formatMessage } from "../lib/formatMessage"
import { useDragTilt } from "../lib/useDragTilt"
import KanbanCardDialog from "./KanbanCardDialog.vue"
import KanbanCardItem from "./KanbanCardItem.vue"
import KanbanToolbar, { type KanbanSwimlaneMode } from "./KanbanToolbar.vue"
import type { KanbanCard, KanbanColumn, KanbanMovePayload } from "./types"

interface ActiveDrag {
  card: KanbanCard
  originColumnId: string
  originIndex: number
  currentColumnId: string
  currentIndex: number
  startX: number
  startY: number
  offsetX: number
  offsetY: number
  x: number
  y: number
  width: number
  active: boolean
}

interface DroppingCard {
  card: KanbanCard
  width: number
  fromX: number
  fromY: number
  fromTilt: number
  toX: number
  toY: number
}

const DRAG_THRESHOLD = 5
const PRIORITIES: readonly NonNullable<KanbanCard["priority"]>[] = ["low", "medium", "high"]

const { messages } = useUiKitConfig()
const kb = computed(() => messages.value.kanban)
const props = withDefaults(
  defineProps<{
    disabled?: boolean
    showAddButton?: boolean
    showToolbar?: boolean
    allowAddColumn?: boolean
    addLabel?: string
    dragEffect?: "smooth" | "none"
    ariaLabel?: string
  }>(),
  {
    disabled: false,
    showAddButton: true,
    showToolbar: true,
    allowAddColumn: true,
    addLabel: "Add card",
    dragEffect: "smooth",
    ariaLabel: "Kanban board"
  }
)

const columns = defineModel<KanbanColumn[]>({ default: () => [] })

const emit = defineEmits<{
  move: [payload: KanbanMovePayload]
  "card-click": [card: KanbanCard, column: KanbanColumn]
  "add-card": [column: KanbanColumn, card?: KanbanCard]
  "update-card": [card: KanbanCard, columnId: string]
  "delete-card": [cardId: string]
  "add-column": [column: KanbanColumn]
}>()

const boardRef = ref<HTMLElement | null>(null)
const drag = ref<ActiveDrag | null>(null)
const dropping = ref<DroppingCard | null>(null)
const droppingOverlayRef = ref<HTMLElement | null>(null)
const composerColumnId = ref<string | null>(null)
const draftTitle = ref("")
const draftPriority = ref<NonNullable<KanbanCard["priority"]>>("medium")
const collapsedCols = ref<Record<string, boolean>>({})
const renamingColId = ref<string | null>(null)
const renameDraft = ref("")
const searchQuery = ref("")
const tagFilter = ref("")
const assigneeFilter = ref("")
const swimlanes = ref<KanbanSwimlaneMode>("none")
const editingCard = ref<{ card: KanbanCard; columnId: string } | null>(null)
const editOpen = ref(false)
const { tilt, start: startTilt, move: moveTilt, stop: stopTilt } = useDragTilt()
let suppressNextClick = false
let dropAnim: Animation | null = null
let dropTimer: ReturnType<typeof setTimeout> | null = null

const allTags = computed(() => {
  const set = new Set<string>()
  for (const col of columns.value) {
    for (const card of col.cards) {
      for (const tag of card.tags ?? []) set.add(tag)
    }
  }
  return [...set].sort()
})

const allAssignees = computed(() => {
  const set = new Set<string>()
  for (const col of columns.value) {
    for (const card of col.cards) {
      if (card.assignee) set.add(card.assignee)
    }
  }
  return [...set].sort()
})

const matchesFilters = (card: KanbanCard) => {
  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    const hay =
      `${card.title} ${card.description ?? ""} ${card.assignee ?? ""} ${(card.tags ?? []).join(" ")}`.toLowerCase()
    if (!hay.includes(q)) return false
  }
  if (tagFilter.value && !(card.tags ?? []).includes(tagFilter.value)) return false
  if (assigneeFilter.value && card.assignee !== assigneeFilter.value) return false
  return true
}

const swimlaneGroups = computed(() => {
  if (swimlanes.value === "none") return [{ key: "all", label: "" }]
  if (swimlanes.value === "priority") {
    return [
      { key: "high", label: "High priority" },
      { key: "medium", label: "Medium priority" },
      { key: "low", label: "Low priority" }
    ]
  }
  const names = allAssignees.value
  return [
    ...names.map((name) => ({ key: name, label: name })),
    { key: "__unassigned", label: "Unassigned" }
  ]
})

const visibleCards = (column: KanbanColumn, laneKey: string) =>
  column.cards.filter((card) => {
    if (!matchesFilters(card)) return false
    if (swimlanes.value === "none") return true
    if (swimlanes.value === "priority") return (card.priority ?? "low") === laneKey
    if (laneKey === "__unassigned") return !card.assignee
    return card.assignee === laneKey
  })

const isOverLimit = (column: KanbanColumn) =>
  typeof column.wipLimit === "number" && column.cards.length > column.wipLimit

const animateColumnHeights = () => {
  if (props.dragEffect !== "smooth" || !boardRef.value) return () => {}
  const columnEls = Array.from(boardRef.value.querySelectorAll<HTMLElement>("[data-kanban-column]"))
  const beforeHeights = captureHeights(columnEls)
  return () => {
    void nextTick(() => animateCapturedHeights(beforeHeights, 240))
  }
}

const moveCardTo = (cardId: string, toColumnId: string, toIndex: number) => {
  const shouldAnimate = props.dragEffect === "smooth" && Boolean(boardRef.value)
  const columnEls = shouldAnimate
    ? Array.from(boardRef.value!.querySelectorAll<HTMLElement>("[data-kanban-column]"))
    : []
  const cardEls = shouldAnimate
    ? Array.from(boardRef.value!.querySelectorAll<HTMLElement>("[data-kanban-card]"))
    : []
  const beforeHeights = captureHeights(columnEls)
  const beforeCards = captureRectsByKey(cardEls, "data-kanban-card")

  const list = columns.value.map((col) => ({ ...col, cards: [...col.cards] }))
  let moved: KanbanCard | undefined

  for (const col of list) {
    const idx = col.cards.findIndex((c) => c.id === cardId)
    if (idx !== -1) {
      moved = col.cards.splice(idx, 1)[0]
      break
    }
  }
  if (!moved) return

  const targetCol = list.find((col) => col.id === toColumnId)
  if (!targetCol) return
  const clamped = Math.max(0, Math.min(toIndex, targetCol.cards.length))
  targetCol.cards.splice(clamped, 0, moved)
  columns.value = list

  if (shouldAnimate) {
    void nextTick(() => {
      animateCapturedHeights(beforeHeights, 240)
      if (!boardRef.value) return
      const nextCards = Array.from(
        boardRef.value.querySelectorAll<HTMLElement>("[data-kanban-card]")
      )
      animateCapturedPositions(beforeCards, nextCards, "data-kanban-card", cardId, 220)
    })
  }
}

const findDropTarget = (clientX: number, clientY: number, cardId: string) => {
  const root = boardRef.value
  if (!root) return null

  const colEls = Array.from(root.querySelectorAll<HTMLElement>("[data-kanban-column]"))
  const targetColEl = colEls.find((el) => {
    const rect = el.getBoundingClientRect()
    return (
      clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom
    )
  })
  if (!targetColEl) return null

  const columnId = targetColEl.dataset.kanbanColumn
  if (!columnId) return null

  const cardEls = Array.from(
    targetColEl.querySelectorAll<HTMLElement>("[data-kanban-card]")
  ).filter((el) => el.dataset.kanbanCard !== cardId)

  let index = cardEls.length
  for (let i = 0; i < cardEls.length; i++) {
    const rect = cardEls[i]!.getBoundingClientRect()
    if (clientY < rect.top + rect.height / 2) {
      index = i
      break
    }
  }

  return { columnId, index }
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

const handleWindowPointerMove = (event: PointerEvent) => {
  const state = drag.value
  if (!state) return

  const dx = event.clientX - state.startX
  const dy = event.clientY - state.startY

  if (!state.active) {
    if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return
    state.active = true
    suppressNextClick = true
    if (props.dragEffect === "smooth") startTilt(event.clientX)
    document.body.style.userSelect = "none"
    document.body.style.cursor = "grabbing"
  }

  if (props.dragEffect === "smooth") moveTilt(event.clientX)
  state.x = event.clientX - state.offsetX
  state.y = event.clientY - state.offsetY

  const hit = findDropTarget(event.clientX, event.clientY, state.card.id)
  if (!hit) return
  if (hit.columnId !== state.currentColumnId || hit.index !== state.currentIndex) {
    moveCardTo(state.card.id, hit.columnId, hit.index)
    state.currentColumnId = hit.columnId
    state.currentIndex = hit.index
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

const finishDrag = (cancelled: boolean) => {
  const state = drag.value
  const releaseTilt = tilt.value
  stopTilt()
  cleanupListeners()

  if (!state || !state.active) {
    drag.value = null
    return
  }

  if (cancelled) {
    moveCardTo(state.card.id, state.originColumnId, state.originIndex)
  } else if (
    state.currentColumnId !== state.originColumnId ||
    state.currentIndex !== state.originIndex
  ) {
    emit("move", {
      card: state.card,
      fromColumnId: state.originColumnId,
      toColumnId: state.currentColumnId,
      toIndex: state.currentIndex
    })
  }

  const shouldAnimateSettle =
    props.dragEffect === "smooth" &&
    !prefersReducedMotion() &&
    typeof Element !== "undefined" &&
    typeof Element.prototype.animate === "function"

  if (shouldAnimateSettle && boardRef.value) {
    cancelDropAnimation()
    const cardSnapshot = state.card
    const fromX = state.x
    const fromY = state.y
    const fromWidth = state.width
    drag.value = null

    void nextTick(() => {
      const targetEl = boardRef.value?.querySelector<HTMLElement>(
        `[data-kanban-card="${cardSnapshot.id}"]`
      )
      if (!targetEl) return
      const targetRect = targetEl.getBoundingClientRect()
      dropping.value = {
        card: cardSnapshot,
        width: targetRect.width || fromWidth,
        fromX,
        fromY,
        fromTilt: releaseTilt,
        toX: targetRect.left,
        toY: targetRect.top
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
            duration: 240,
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
        dropTimer = setTimeout(finishSettle, 280)
      })
    })
  } else {
    drag.value = null
  }

  setTimeout(() => {
    suppressNextClick = false
  }, 0)
}

const handleWindowPointerUp = () => finishDrag(false)
const handleWindowPointerCancel = () => finishDrag(true)
const handleWindowKeydown = (event: KeyboardEvent) => {
  if (event.key === "Escape") finishDrag(true)
}

const handleCardPointerDown = (
  event: PointerEvent,
  card: KanbanCard,
  columnId: string,
  index: number
) => {
  if (props.disabled || event.button !== 0) return
  const target = event.target instanceof Element ? event.target : null
  if (target?.closest("[data-kanban-no-drag]")) return

  cancelDropAnimation()
  const cardEl = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
  if (!cardEl) return
  const rect = cardEl.getBoundingClientRect()

  drag.value = {
    card,
    originColumnId: columnId,
    originIndex: index,
    currentColumnId: columnId,
    currentIndex: index,
    startX: event.clientX,
    startY: event.clientY,
    offsetX: event.clientX - rect.left,
    offsetY: event.clientY - rect.top,
    x: rect.left,
    y: rect.top,
    width: rect.width,
    active: false
  }

  window.addEventListener("pointermove", handleWindowPointerMove)
  window.addEventListener("pointerup", handleWindowPointerUp)
  window.addEventListener("pointercancel", handleWindowPointerCancel)
  window.addEventListener("keydown", handleWindowKeydown)
}

const handleKeyboardMove = (
  columnIndex: number,
  card: KanbanCard,
  direction: "left" | "right" | "up" | "down"
) => {
  const sourceCol = columns.value[columnIndex]
  if (!sourceCol) return
  const cardIndex = sourceCol.cards.findIndex((c) => c.id === card.id)
  if (cardIndex < 0) return

  if (direction === "up" || direction === "down") {
    const targetIndex = direction === "up" ? cardIndex - 1 : cardIndex + 1
    if (targetIndex < 0 || targetIndex >= sourceCol.cards.length) return
    moveCardTo(card.id, sourceCol.id, targetIndex)
    emit("move", {
      card,
      fromColumnId: sourceCol.id,
      toColumnId: sourceCol.id,
      toIndex: targetIndex
    })
    return
  }

  const targetCol = columns.value[direction === "left" ? columnIndex - 1 : columnIndex + 1]
  if (!targetCol) return
  const targetIndex = targetCol.cards.length
  moveCardTo(card.id, targetCol.id, targetIndex)
  emit("move", {
    card,
    fromColumnId: sourceCol.id,
    toColumnId: targetCol.id,
    toIndex: targetIndex
  })
}

const handleMoveColumn = (index: number, delta: -1 | 1) => {
  const target = index + delta
  if (target < 0 || target >= columns.value.length) return
  const beforeCols =
    props.dragEffect === "smooth" && boardRef.value
      ? captureRectsByKey(
          Array.from(boardRef.value.querySelectorAll<HTMLElement>("[data-kanban-column]")),
          "data-kanban-column"
        )
      : null
  const next = [...columns.value]
  const [moved] = next.splice(index, 1)
  if (!moved) return
  next.splice(target, 0, moved)
  columns.value = next
  if (beforeCols && boardRef.value) {
    void nextTick(() => {
      if (!boardRef.value) return
      animateCapturedPositions(
        beforeCols,
        Array.from(boardRef.value.querySelectorAll<HTMLElement>("[data-kanban-column]")),
        "data-kanban-column",
        undefined,
        220
      )
    })
  }
}

const handleToggleCollapse = (columnId: string) => {
  collapsedCols.value = { ...collapsedCols.value, [columnId]: !collapsedCols.value[columnId] }
}

const startRenameColumn = (column: KanbanColumn) => {
  renamingColId.value = column.id
  renameDraft.value = column.title
}

const commitRenameColumn = (columnId: string) => {
  const trimmed = renameDraft.value.trim()
  renamingColId.value = null
  if (!trimmed) return
  columns.value = columns.value.map((col) =>
    col.id === columnId ? { ...col, title: trimmed } : col
  )
}

const columnMenuItems = (colIndex: number) => [
  { value: "rename", label: "Rename column", icon: Pencil },
  { value: "move-left", label: "Move left", icon: ChevronLeft, disabled: colIndex === 0 },
  {
    value: "move-right",
    label: "Move right",
    icon: ChevronRight,
    disabled: colIndex === columns.value.length - 1
  }
]

const handleColumnMenuSelect = (action: string, column: KanbanColumn, colIndex: number) => {
  if (action === "rename") startRenameColumn(column)
  else if (action === "move-left") handleMoveColumn(colIndex, -1)
  else if (action === "move-right") handleMoveColumn(colIndex, 1)
}

const handleAddColumn = (title: string) => {
  const col: KanbanColumn = {
    id: `col-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    color: "info",
    cards: []
  }
  columns.value = [...columns.value, col]
  emit("add-column", col)
}

const handleCardClick = (card: KanbanCard, column: KanbanColumn) => {
  if (suppressNextClick) return
  emit("card-click", card, column)
  if (!props.disabled) {
    editingCard.value = { card, columnId: column.id }
    editOpen.value = true
  }
}

const handleSaveCard = (payload: { card: KanbanCard; columnId: string }) => {
  const finishAnim = animateColumnHeights()
  const list = columns.value.map((col) => ({ ...col, cards: [...col.cards] }))
  let foundInColId: string | null = null
  for (const col of list) {
    const idx = col.cards.findIndex((c) => c.id === payload.card.id)
    if (idx !== -1) {
      foundInColId = col.id
      if (col.id === payload.columnId) {
        col.cards[idx] = payload.card
      } else {
        col.cards.splice(idx, 1)
      }
      break
    }
  }
  if (foundInColId && foundInColId !== payload.columnId) {
    const target = list.find((col) => col.id === payload.columnId)
    target?.cards.push(payload.card)
  }
  columns.value = list
  emit("update-card", payload.card, payload.columnId)
  finishAnim()
}

const handleDeleteCard = (cardId: string) => {
  const finishAnim = animateColumnHeights()
  columns.value = columns.value.map((col) => ({
    ...col,
    cards: col.cards.filter((c) => c.id !== cardId)
  }))
  emit("delete-card", cardId)
  finishAnim()
}

const openComposer = (columnId: string) => {
  const finishAnim = animateColumnHeights()
  if (collapsedCols.value[columnId]) {
    collapsedCols.value = { ...collapsedCols.value, [columnId]: false }
  }
  composerColumnId.value = columnId
  draftTitle.value = ""
  draftPriority.value = "medium"
  finishAnim()
}

const closeComposer = () => {
  const finishAnim = animateColumnHeights()
  composerColumnId.value = null
  draftTitle.value = ""
  finishAnim()
}

const handleSubmitComposer = (column: KanbanColumn) => {
  const trimmed = draftTitle.value.trim()
  if (!trimmed) return
  const finishAnim = animateColumnHeights()
  const nextCard: KanbanCard = {
    id: `card-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: trimmed,
    priority: draftPriority.value
  }
  columns.value = columns.value.map((col) =>
    col.id === column.id ? { ...col, cards: [...col.cards, nextCard] } : col
  )
  composerColumnId.value = null
  draftTitle.value = ""
  emit("add-card", column, nextCard)
  finishAnim()
}

const handleSelectPriority = (priority: NonNullable<KanbanCard["priority"]>) => {
  draftPriority.value = priority
}

onBeforeUnmount(() => {
  cleanupListeners()
  cancelDropAnimation()
})
</script>

<template>
  <div class="w-full min-w-0 space-y-2.5">
    <kanban-toolbar
      v-if="props.showToolbar"
      v-model:search="searchQuery"
      v-model:tag="tagFilter"
      v-model:assignee="assigneeFilter"
      v-model:swimlanes="swimlanes"
      :tags="allTags"
      :assignees="allAssignees"
      :disabled="props.disabled"
      :allow-add-column="props.allowAddColumn"
      @add-column="handleAddColumn"
    />

    <tact-scroll-block
      orientation="horizontal"
      type="hover"
      class="w-full min-w-0"
    >
      <div
        ref="boardRef"
        role="region"
        class="w-full space-y-3 pb-1"
        :aria-label="props.ariaLabel"
      >
        <div
          v-for="lane in swimlaneGroups"
          :key="lane.key"
          class="space-y-1.5"
        >
          <div
            v-if="lane.label"
            class="border-border-200 flex items-center gap-2 border-b pb-1"
          >
            <span class="text-fg-500 text-xs font-semibold tracking-wide uppercase">
              {{ lane.label }}
            </span>
          </div>

          <div class="flex w-full items-start gap-3">
            <section
              v-for="(column, colIndex) in columns"
              :key="column.id"
              class="border-border-200 bg-surface-50 flex flex-col rounded-(--ui-card-radius) border p-3"
              :class="[
                collapsedCols[column.id]
                  ? 'w-11 shrink-0 items-center px-1.5'
                  : 'min-w-[210px] flex-1 basis-0',
                props.dragEffect === 'none'
                  ? ''
                  : 'transition-colors duration-(--ui-dur-fast) ease-(--ui-ease)',
                drag?.active && drag.currentColumnId === column.id
                  ? 'border-primary/40 bg-primary-50/30'
                  : ''
              ]"
              :aria-label="column.title"
              :data-kanban-column="column.id"
            >
              <template v-if="collapsedCols[column.id]">
                <tact-button
                  size="xs"
                  color="neutral"
                  variant="ghost"
                  :icon="PanelLeftOpen"
                  :aria-label="
                    formatMessage(kb?.expandColumn ?? 'Expand {column}', { column: column.title })
                  "
                  :title="
                    formatMessage(kb?.expandColumn ?? 'Expand {column}', { column: column.title })
                  "
                  @click="() => handleToggleCollapse(column.id)"
                />
                <tact-status-badge
                  size="xxs"
                  variant="soft"
                  color="neutral"
                  class="my-2"
                  :label="String(visibleCards(column, lane.key).length)"
                />
                <span class="text-fg-500 py-2 text-xs font-semibold [writing-mode:vertical-rl]">
                  {{ column.title }}
                </span>
              </template>

              <template v-else>
                <div class="mb-2 flex items-center justify-between gap-1 px-0.5">
                  <div class="flex min-w-0 items-center gap-1.5">
                    <span
                      class="size-2 shrink-0 rounded-full"
                      :class="
                        column.color === 'success'
                          ? 'bg-success'
                          : column.color === 'warning'
                            ? 'bg-warning'
                            : column.color === 'danger'
                              ? 'bg-danger'
                              : column.color === 'info'
                                ? 'bg-info'
                                : column.color === 'secondary'
                                  ? 'bg-secondary'
                                  : 'bg-primary'
                      "
                      aria-hidden="true"
                    />
                    <form
                      v-if="renamingColId === column.id"
                      class="min-w-0 flex-1"
                      @submit.prevent="() => commitRenameColumn(column.id)"
                    >
                      <tact-input
                        v-model="renameDraft"
                        size="sm"
                        @blur="() => commitRenameColumn(column.id)"
                        @keydown.esc="renamingColId = null"
                      />
                    </form>
                    <h3
                      v-else
                      class="text-fg truncate text-sm font-semibold"
                    >
                      {{ column.title }}
                    </h3>
                  </div>

                  <div class="flex shrink-0 items-center gap-0.5">
                    <tact-status-badge
                      size="xxs"
                      variant="soft"
                      :color="isOverLimit(column) ? 'danger' : 'neutral'"
                      :label="
                        column.wipLimit
                          ? `${visibleCards(column, lane.key).length}/${column.wipLimit}`
                          : String(visibleCards(column, lane.key).length)
                      "
                    />
                    <tact-button
                      v-if="lane.key === 'all'"
                      size="xs"
                      color="neutral"
                      variant="ghost"
                      :icon="PanelLeftClose"
                      :aria-label="
                        formatMessage(kb?.collapseColumn ?? 'Collapse {column}', {
                          column: column.title
                        })
                      "
                      :title="
                        formatMessage(kb?.collapseColumn ?? 'Collapse {column}', {
                          column: column.title
                        })
                      "
                      @click="() => handleToggleCollapse(column.id)"
                    />
                    <tact-dropdown
                      v-if="!props.disabled && lane.key === 'all'"
                      trigger-as-child
                      :items="columnMenuItems(colIndex)"
                      @select="(action) => handleColumnMenuSelect(action, column, colIndex)"
                    >
                      <template #trigger>
                        <tact-button
                          size="xs"
                          color="neutral"
                          variant="ghost"
                          :icon="MoreVertical"
                          :aria-label="
                            formatMessage(kb?.columnActions ?? 'Column actions for {column}', {
                              column: column.title
                            })
                          "
                          :title="
                            formatMessage(kb?.columnActions ?? 'Column actions for {column}', {
                              column: column.title
                            })
                          "
                        />
                      </template>
                    </tact-dropdown>
                  </div>
                </div>

                <ul class="flex min-h-24 flex-1 flex-col gap-2.5">
                  <li
                    v-for="(card, cardIndex) in visibleCards(column, lane.key)"
                    :key="card.id"
                    class="touch-none"
                    :data-kanban-card="card.id"
                    @pointerdown="
                      (event) => handleCardPointerDown(event, card, column.id, cardIndex)
                    "
                  >
                    <kanban-card-item
                      :card="card"
                      :disabled="props.disabled"
                      :drag-effect="props.dragEffect"
                      :is-placeholder="
                        Boolean(
                          (drag?.active && drag.card.id === card.id) ||
                          dropping?.card.id === card.id
                        )
                      "
                      :can-move-left="colIndex > 0"
                      :can-move-right="colIndex < columns.length - 1"
                      :can-move-up="cardIndex > 0"
                      :can-move-down="cardIndex < visibleCards(column, lane.key).length - 1"
                      @click="() => handleCardClick(card, column)"
                      @move="(direction) => handleKeyboardMove(colIndex, card, direction)"
                    />
                  </li>
                </ul>

                <form
                  v-if="composerColumnId === column.id && lane.key === 'all'"
                  class="border-border-200 bg-surface mt-2 space-y-2 rounded-(--ui-radius-md) border p-2 shadow-1"
                  @submit.prevent="() => handleSubmitComposer(column)"
                >
                  <tact-input
                    v-model="draftTitle"
                    size="sm"
                    :placeholder="kb?.cardTitlePlaceholder ?? 'Card title'"
                    @keydown.esc="closeComposer"
                  />
                  <div class="flex flex-wrap items-center gap-1">
                    <button
                      v-for="level in PRIORITIES"
                      :key="level"
                      type="button"
                      class="cursor-pointer rounded-(--ui-badge-radius) border px-2 py-0.5 text-[10px] font-medium transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
                      :class="
                        draftPriority === level
                          ? 'border-primary bg-primary-50 text-fg'
                          : 'border-border-200 text-fg-500 hover:text-fg'
                      "
                      @click="() => handleSelectPriority(level)"
                    >
                      {{ level }}
                    </button>
                  </div>
                  <div class="flex items-center justify-end gap-1">
                    <tact-button
                      type="button"
                      size="xs"
                      color="neutral"
                      variant="ghost"
                      @click="closeComposer"
                    >
                      Cancel
                    </tact-button>
                    <tact-button
                      type="submit"
                      size="xs"
                      :disabled="!draftTitle.trim()"
                    >
                      Add
                    </tact-button>
                  </div>
                </form>

                <div
                  v-else-if="props.showAddButton && !props.disabled && lane.key === 'all'"
                  class="mt-2.5"
                >
                  <tact-button
                    size="sm"
                    color="neutral"
                    variant="ghost"
                    class="text-fg-600 hover:bg-surface w-full justify-start"
                    :prepend-icon="Plus"
                    :aria-label="
                      formatMessage(kb?.addToColumn ?? '{action} to {column}', {
                        action: props.addLabel,
                        column: column.title
                      })
                    "
                    @click="() => openComposer(column.id)"
                  >
                    {{ props.addLabel }}
                  </tact-button>
                </div>
              </template>
            </section>
          </div>
        </div>
      </div>

      <teleport to="body">
        <div
          v-if="drag?.active"
          class="pointer-events-none fixed top-0 left-0 z-50"
          :style="{
            width: `${drag.width}px`,
            transform:
              props.dragEffect === 'smooth'
                ? `translate3d(${drag.x}px, ${drag.y}px, 0) rotate(${tilt.toFixed(2)}deg)`
                : `translate3d(${drag.x}px, ${drag.y}px, 0)`
          }"
        >
          <kanban-card-item
            :card="drag.card"
            :drag-effect="props.dragEffect"
            is-floating
          />
        </div>

        <div
          v-else-if="dropping"
          ref="droppingOverlayRef"
          class="pointer-events-none fixed top-0 left-0 z-50 will-change-transform"
          :style="{
            width: `${dropping.width}px`,
            transform: `translate3d(${dropping.fromX}px, ${dropping.fromY}px, 0) rotate(${dropping.fromTilt.toFixed(2)}deg) scale(1.03)`
          }"
          data-kanban-settling
        >
          <kanban-card-item
            :card="dropping.card"
            :drag-effect="props.dragEffect"
          />
        </div>
      </teleport>
    </tact-scroll-block>

    <kanban-card-dialog
      v-model="editOpen"
      :card="editingCard?.card ?? null"
      :column-id="editingCard?.columnId ?? ''"
      :columns="columns"
      @save="handleSaveCard"
      @delete="handleDeleteCard"
    />
  </div>
</template>
