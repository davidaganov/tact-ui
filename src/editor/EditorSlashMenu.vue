<script setup lang="ts">
import { type Component, computed, ref, watch } from "vue"
import TactIcon from "../components/ui/TactIcon.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export interface SlashCommandItem {
  id: string
  label: string
  description: string
  icon: Component
  run: () => void
}

const props = withDefaults(
  defineProps<{
    items: readonly SlashCommandItem[]
    activeIndex: number
    x: number
    y: number
    placement?: "bottom" | "top"
  }>(),
  {
    placement: "bottom"
  }
)

const emit = defineEmits<{
  select: [item: SlashCommandItem]
}>()

const { messages } = useAddonConfig("editor", translations)
const listRef = ref<HTMLElement | null>(null)
const editorText = computed(() => messages.value.editor)
const slashLabel = computed(() => editorText.value?.slashCommands ?? "Slash commands")

const handleSelect = (item: SlashCommandItem) => {
  emit("select", item)
}

watch(
  () => props.activeIndex,
  (idx) => {
    const el = listRef.value?.querySelectorAll<HTMLElement>('[role="option"]')[idx]
    el?.scrollIntoView({ block: "nearest" })
  }
)
</script>

<template>
  <div
    ref="listRef"
    role="listbox"
    :aria-label="slashLabel"
    data-ui-panel="dropdown"
    class="border-border-200 bg-surface pointer-events-auto fixed z-(--ui-z-popover) max-h-64 w-60 overflow-y-auto rounded-(--ui-dropdown-radius) border p-1 shadow-3"
    :class="props.placement === 'top' ? '-translate-y-full' : ''"
    :style="{ left: `${props.x}px`, top: `${props.y}px` }"
    data-editor-slash-menu
    data-dismissable-layer
    @mousedown.prevent
  >
    <button
      v-for="(item, idx) in props.items"
      :key="item.id"
      type="button"
      role="option"
      :aria-selected="idx === props.activeIndex"
      class="flex w-full cursor-pointer items-center gap-2.5 rounded-(--ui-radius-sm) px-2.5 py-1.5 text-start transition-colors focus-visible:outline-none"
      :class="idx === props.activeIndex ? 'bg-primary-50 text-fg' : 'text-fg hover:bg-surface-50'"
      @click="() => handleSelect(item)"
    >
      <tact-icon
        :icon="item.icon"
        :size="15"
        class="text-fg-500 shrink-0"
      />
      <div class="min-w-0">
        <p class="truncate text-xs font-medium">{{ item.label }}</p>
        <p class="text-fg-500 truncate text-[11px]">{{ item.description }}</p>
      </div>
    </button>
    <p
      v-if="!props.items.length"
      class="text-fg-500 px-2.5 py-2 text-xs"
    >
      {{ editorText?.noCommand ?? "No matching command" }}
    </p>
  </div>
</template>
