<script setup lang="ts">
import { computed } from "vue"
import { CornerDownLeft } from "@lucide/vue"
import { getHighlightedTextParts } from "../../../lib/commandPaletteSearch"
import type { CommandPaletteDisplayItem } from "../../../types"
import TactIcon from "../../ui/TactIcon.vue"

const props = defineProps<{
  item: CommandPaletteDisplayItem
  query: string
  active: boolean
}>()

const emit = defineEmits<{
  (e: "select"): void
  (e: "hover"): void
}>()

const titleParts = computed(() => getHighlightedTextParts(props.item.title, props.query))

const subtitleParts = computed(() =>
  props.item.subtitle ? getHighlightedTextParts(props.item.subtitle, props.query) : []
)

const handleSelect = () => {
  emit("select")
}

const handleHover = () => {
  emit("hover")
}
</script>

<template>
  <button
    class="flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-start outline-none transition-colors duration-fast"
    type="button"
    role="option"
    tabindex="-1"
    :aria-selected="props.active"
    :data-active="props.active"
    :class="props.active ? 'bg-surface-100 text-fg-900' : 'text-fg-700 hover:bg-surface-50'"
    @click="handleSelect"
    @mousemove="handleHover"
  >
    <tact-icon
      class="shrink-0 transition-colors duration-fast"
      :class="props.active ? 'text-primary-500' : 'text-fg-400'"
      :icon="props.item.icon"
      :size="16"
    />

    <div class="min-w-0 flex-1">
      <div class="truncate text-[13px] font-medium leading-snug text-fg">
        <template
          v-for="(part, i) in titleParts"
          :key="i"
        >
          <mark
            v-if="part.highlight"
            class="rounded-xs bg-(--ui-primary)/20 px-0.5 font-semibold text-fg"
          >
            {{ part.text }}
          </mark>
          <span v-else>{{ part.text }}</span>
        </template>
      </div>

      <div
        v-if="props.item.subtitle"
        class="truncate text-[11px] leading-snug text-fg-500"
      >
        <template
          v-for="(part, i) in subtitleParts"
          :key="i"
        >
          <mark
            v-if="part.highlight"
            class="rounded-xs bg-(--ui-primary)/15 px-0.5 font-medium text-fg"
          >
            {{ part.text }}
          </mark>
          <span v-else>{{ part.text }}</span>
        </template>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-2">
      <span
        v-if="Number(props.item.badge) > 0"
        class="rounded-(--ui-badge-radius) bg-surface-200 px-1.5 py-0.5 text-[11px] font-medium leading-none text-fg-700"
      >
        {{ props.item.badge }}
      </span>

      <tact-icon
        v-if="props.active"
        class="hidden text-fg-400 sm:inline-flex"
        :icon="CornerDownLeft"
        :size="13"
      />
    </div>
  </button>
</template>
