<script setup lang="ts">
import { computed } from "vue"
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, GripVertical } from "@lucide/vue"
import TactEntityAvatar from "../components/base/TactEntityAvatar.vue"
import TactButton from "../components/ui/TactButton.vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { formatMessage } from "../lib/formatMessage"
import type { UiColor } from "../types"
import translations from "./messages.json"
import type { KanbanCard } from "./types"

const PRIORITY_COLOR: Record<NonNullable<KanbanCard["priority"]>, UiColor> = {
  low: "neutral",
  medium: "warning",
  high: "danger"
}

const { messages } = useAddonConfig("kanban", translations)
const kb = computed(() => messages.value.kanban)
const props = withDefaults(
  defineProps<{
    card: KanbanCard
    disabled?: boolean
    isPlaceholder?: boolean
    isFloating?: boolean
    dragEffect?: "smooth" | "none"
    canMoveLeft?: boolean
    canMoveRight?: boolean
    canMoveUp?: boolean
    canMoveDown?: boolean
  }>(),
  {
    disabled: false,
    isPlaceholder: false,
    isFloating: false,
    dragEffect: "smooth",
    canMoveLeft: false,
    canMoveRight: false,
    canMoveUp: false,
    canMoveDown: false
  }
)

const emit = defineEmits<{
  click: []
  move: [direction: "left" | "right" | "up" | "down"]
}>()

const handleClick = () => {
  emit("click")
}

const handleKeydown = (event: KeyboardEvent) => {
  if (props.disabled || !event.altKey) return
  const map: Record<string, "left" | "right" | "up" | "down"> = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down"
  }
  const direction = map[event.key]
  if (!direction) return
  event.preventDefault()
  emit("move", direction)
}

const handleMove = (direction: "left" | "right" | "up" | "down") => {
  emit("move", direction)
}
</script>

<template>
  <div
    class="group relative rounded-(--ui-radius-md) border p-3 select-none"
    :class="
      props.isPlaceholder
        ? 'border-primary/50 bg-primary-50/60 border-dashed shadow-none'
        : props.isFloating
          ? props.dragEffect === 'smooth'
            ? 'border-primary/60 bg-surface shadow-3 ring-primary/20 scale-[1.03] ring-2'
            : 'border-border-200 bg-surface shadow-1 opacity-80'
          : [
              'border-border-200 bg-surface hover:border-primary/40 shadow-1',
              props.dragEffect === 'none'
                ? ''
                : 'transition-colors duration-(--ui-dur-fast) ease-(--ui-ease)',
              props.disabled ? '' : 'cursor-grab active:cursor-grabbing'
            ]
    "
  >
    <div :class="props.isPlaceholder ? 'invisible' : ''">
      <div class="flex items-start gap-2">
        <span
          v-if="!props.disabled"
          class="text-fg-400 group-hover:text-fg mt-0.5 shrink-0 transition-colors"
          aria-hidden="true"
        >
          <grip-vertical class="size-3.5" />
        </span>

        <button
          type="button"
          class="min-w-0 flex-1 cursor-pointer text-start focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
          :tabindex="props.isFloating || props.isPlaceholder ? -1 : 0"
          @click="handleClick"
          @keydown="handleKeydown"
        >
          <p class="text-fg text-[13px] leading-snug font-semibold">
            {{ props.card.title }}
          </p>
          <p
            v-if="props.card.description"
            class="text-fg-500 mt-1 line-clamp-2 text-xs leading-relaxed"
          >
            {{ props.card.description }}
          </p>
        </button>
      </div>

      <div
        v-if="props.card.tags?.length || props.card.priority || props.card.assignee"
        class="mt-3 flex items-center justify-between gap-2"
      >
        <div class="flex min-w-0 flex-wrap items-center gap-1">
          <tact-status-badge
            v-if="props.card.priority"
            size="xxs"
            variant="soft"
            :color="PRIORITY_COLOR[props.card.priority]"
            :label="props.card.priorityLabel ?? kb?.[props.card.priority] ?? props.card.priority"
          />
          <tact-status-badge
            v-for="tag in props.card.tags"
            :key="tag"
            size="xxs"
            color="neutral"
            variant="outline"
            :label="tag"
          />
        </div>

        <tact-entity-avatar
          v-if="props.card.assignee"
          size="xs"
          class="shrink-0"
          :label="props.card.assignee"
        />
      </div>

      <div
        v-if="!props.disabled && !props.isFloating"
        data-kanban-no-drag
        class="border-border-200 bg-surface/95 pointer-events-none absolute end-1.5 bottom-1.5 z-10 flex items-center gap-0.5 rounded-(--ui-radius-sm) border p-0.5 opacity-0 shadow-2 backdrop-blur-xs transition-opacity group-has-[:focus-visible]:pointer-events-auto group-has-[:focus-visible]:opacity-100"
      >
        <tact-button
          size="xs"
          color="neutral"
          variant="ghost"
          :icon="ArrowLeft"
          :disabled="!props.canMoveLeft"
          :aria-label="
            formatMessage(kb?.movePrevColumn ?? 'Move {title} to previous column', {
              title: props.card.title
            })
          "
          :title="
            formatMessage(kb?.movePrevColumn ?? 'Move {title} to previous column', {
              title: props.card.title
            })
          "
          @click="() => handleMove('left')"
        />
        <tact-button
          size="xs"
          color="neutral"
          variant="ghost"
          :icon="ArrowUp"
          :disabled="!props.canMoveUp"
          :aria-label="formatMessage(kb?.moveUp ?? 'Move {title} up', { title: props.card.title })"
          :title="formatMessage(kb?.moveUp ?? 'Move {title} up', { title: props.card.title })"
          @click="() => handleMove('up')"
        />
        <tact-button
          size="xs"
          color="neutral"
          variant="ghost"
          :icon="ArrowDown"
          :disabled="!props.canMoveDown"
          :aria-label="
            formatMessage(kb?.moveDown ?? 'Move {title} down', { title: props.card.title })
          "
          :title="formatMessage(kb?.moveDown ?? 'Move {title} down', { title: props.card.title })"
          @click="() => handleMove('down')"
        />
        <tact-button
          size="xs"
          color="neutral"
          variant="ghost"
          :icon="ArrowRight"
          :disabled="!props.canMoveRight"
          :aria-label="
            formatMessage(kb?.moveNextColumn ?? 'Move {title} to next column', {
              title: props.card.title
            })
          "
          :title="
            formatMessage(kb?.moveNextColumn ?? 'Move {title} to next column', {
              title: props.card.title
            })
          "
          @click="() => handleMove('right')"
        />
      </div>
    </div>
  </div>
</template>
