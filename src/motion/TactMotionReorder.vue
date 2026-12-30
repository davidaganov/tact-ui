<script setup lang="ts" generic="TItem extends Record<string, unknown>">
import { MotionConfig, ReorderGroup, ReorderItem } from "motion-v"
import { computed, nextTick, ref } from "vue"
import { GripVertical } from "@lucide/vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { formatMessage } from "../lib/formatMessage"
import translations from "./messages.json"

const props = withDefaults(
  defineProps<{
    keyField?: string
    labelField?: string
    metaField?: string
    axis?: "y" | "x"
  }>(),
  {
    keyField: "id",
    labelField: "label",
    metaField: "meta",
    axis: "y"
  }
)

const items = defineModel<TItem[]>({ default: () => [] })

const keyOf = (item: TItem, index: number) => {
  const value = item[props.keyField]
  return typeof value === "string" || typeof value === "number" ? value : index
}

const handleReorder = (next: unknown[]) => {
  items.value = next as TItem[]
}

const { messages } = useAddonConfig("motion", translations)
const labelOf = (item: TItem) => String(item[props.labelField] ?? "")
const moveLabel = computed(() => messages.value.motion?.move ?? "Move {title}")
const announcement = ref("")

const handleKeydown = async (event: KeyboardEvent, index: number) => {
  const handle = event.currentTarget as HTMLElement
  const isRtl = props.axis === "x" && getComputedStyle(handle).direction === "rtl"
  const [back, forward] =
    props.axis === "y" ? ["ArrowUp", "ArrowDown"] : ["ArrowLeft", "ArrowRight"]
  if (event.key !== back && event.key !== forward) return
  event.preventDefault()
  const target = index + ((event.key === forward) === isRtl ? -1 : 1)
  const item = items.value[index]
  if (!item || target < 0 || target >= items.value.length) return

  const next = items.value.filter((entry) => entry !== item)
  next.splice(target, 0, item)
  items.value = next
  announcement.value = `${labelOf(item)}: ${target + 1} / ${next.length}`
  // The browser takes the focus away from an element that moves in the document
  await nextTick()
  handle.focus()
}
</script>

<template>
  <motion-config reduced-motion="user">
    <reorder-group
      as="ul"
      :axis="props.axis"
      :values="items"
      class="flex w-full min-w-0 gap-2"
      :class="props.axis === 'x' ? 'flex-row flex-wrap' : 'flex-col'"
      @update:values="handleReorder"
    >
      <reorder-item
        v-for="(item, index) in items"
        :key="keyOf(item, index)"
        v-slot="{ isDragging }"
        as="li"
        :value="item"
        class="list-none"
      >
        <div
          class="border-border-200 bg-surface flex cursor-grab items-center justify-between gap-3 rounded-(--ui-radius-md) border px-3 py-2.5 select-none active:cursor-grabbing"
          :class="
            isDragging
              ? 'border-primary/60 shadow-3 ring-primary/20 ring-2'
              : 'hover:border-primary/40 shadow-1'
          "
        >
          <div class="flex min-w-0 items-center gap-2">
            <button
              type="button"
              class="text-fg-400 hover:text-fg-500 -m-1 shrink-0 cursor-[inherit] rounded-(--ui-radius-xs) p-1 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              :aria-label="formatMessage(moveLabel, { title: labelOf(item) })"
              @keydown="(event) => handleKeydown(event, index)"
            >
              <grip-vertical
                class="size-3.5"
                aria-hidden="true"
              />
            </button>
            <slot
              :item="item"
              :index="index"
              :is-dragging="isDragging"
            >
              <span class="text-fg truncate text-sm font-medium">
                {{ labelOf(item) }}
              </span>
            </slot>
          </div>
          <tact-status-badge
            v-if="item[props.metaField]"
            size="xxs"
            color="neutral"
            variant="soft"
            :label="String(item[props.metaField])"
          />
        </div>
      </reorder-item>
    </reorder-group>
    <span
      class="sr-only"
      role="status"
    >
      {{ announcement }}
    </span>
  </motion-config>
</template>
