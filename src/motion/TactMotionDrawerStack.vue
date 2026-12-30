<script setup lang="ts">
import { AnimatePresence, Motion, MotionConfig } from "motion-v"
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { Bell, ChevronDown, ChevronUp, RotateCcw, X } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { colorClasses, toneStyle } from "../lib/appearance"
import { formatMessage } from "../lib/formatMessage"
import type { UiColor } from "../types"
import translations from "./messages.json"

export interface MotionStackItem {
  id: string
  title: string
  subtitle?: string
  meta?: string
  color?: UiColor
}

const props = withDefaults(
  defineProps<{
    fanMode?: "click" | "hover" | "always"
    dismissible?: boolean
    maxVisible?: number
    title?: string
    emptyText?: string
  }>(),
  {
    fanMode: "click",
    dismissible: true,
    maxVisible: 4,
    title: undefined,
    emptyText: undefined
  }
)

const { messages } = useAddonConfig("motion", translations)
const text = computed(() => messages.value.motion)
const stackTitle = computed(() => props.title ?? text.value?.notifications ?? "Notifications")
const dismissLabel = (item: MotionStackItem) =>
  formatMessage(text.value?.dismiss ?? "Dismiss {title}", { title: item.title })

const items = defineModel<MotionStackItem[]>({ default: () => [] })
const expanded = defineModel<boolean>("expanded", { default: false })

const emit = defineEmits<{
  select: [item: MotionStackItem]
  dismiss: [item: MotionStackItem]
  restore: []
}>()

const rootRef = ref<HTMLElement | null>(null)
const hovered = ref(false)
const dismissed = ref<MotionStackItem[]>([])

const isFanned = computed(() => {
  if (props.fanMode === "always") return true
  if (props.fanMode === "hover") return hovered.value || expanded.value
  return expanded.value
})

const visibleItems = computed(() =>
  isFanned.value ? items.value : items.value.slice(0, Math.max(1, props.maxVisible))
)

const hiddenCount = computed(() => Math.max(0, items.value.length - visibleItems.value.length))

const collapsedHeightPx = computed(() => {
  const count = visibleItems.value.length
  if (count === 0) return 80
  return 76 + (count - 1) * 14
})

const collapsedAnimate = (index: number) => {
  const lift = hovered.value ? 3 : 0
  return {
    y: index * 12 - lift * (index === 0 ? 1 : 0.4),
    scale: Math.max(0.84, 1 - index * 0.045),
    rotate: hovered.value ? (index % 2 === 0 ? -0.6 : 0.8) * Math.min(index, 2) : 0,
    opacity: Math.max(0.45, 1 - index * 0.16)
  }
}

const fannedAnimate = (index: number) => ({
  y: 0,
  scale: 1,
  rotate: index % 2 === 0 ? -0.4 : 0.4,
  opacity: 1
})

// Nobody sees the text below the first card, so Tab and screen readers should not find it either
const isCovered = (index: number) => !isFanned.value && index > 0

const handleToggleExpand = () => {
  if (props.fanMode === "always") return
  expanded.value = !expanded.value
}

const handleCardClick = (item: MotionStackItem) => {
  if (!isFanned.value && props.fanMode === "click" && items.value.length > 1) {
    expanded.value = true
    return
  }
  emit("select", item)
}

const handleDismiss = (item: MotionStackItem) => {
  dismissed.value = [...dismissed.value, item]
  items.value = items.value.filter((entry) => entry.id !== item.id)
  emit("dismiss", item)
}

const handleRestore = () => {
  if (dismissed.value.length === 0) return
  items.value = [...items.value, ...dismissed.value]
  dismissed.value = []
  emit("restore")
}

const handleMouseEnter = () => {
  hovered.value = true
}

const handleMouseLeave = () => {
  hovered.value = false
}

onMounted(() => {
  const el = rootRef.value
  if (!el) return
  el.addEventListener("pointerenter", handleMouseEnter)
  el.addEventListener("pointerleave", handleMouseLeave)
})

onBeforeUnmount(() => {
  const el = rootRef.value
  if (!el) return
  el.removeEventListener("pointerenter", handleMouseEnter)
  el.removeEventListener("pointerleave", handleMouseLeave)
})

watch(
  () => items.value.length,
  (len) => {
    if (len <= 1 && expanded.value && props.fanMode !== "always") {
      expanded.value = false
    }
  }
)
</script>

<template>
  <div
    ref="rootRef"
    role="region"
    class="w-full max-w-md min-w-0"
    :aria-label="stackTitle"
    data-motion-drawer-stack
  >
    <div class="mb-2.5 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <span class="text-fg text-xs font-semibold">
          {{ stackTitle }}
        </span>
        <tact-status-badge
          size="xxs"
          color="primary"
          variant="soft"
          :label="String(items.length)"
        />
      </div>

      <div class="flex items-center gap-1">
        <tact-button
          v-if="dismissed.length > 0"
          size="xs"
          color="neutral"
          variant="ghost"
          :prepend-icon="RotateCcw"
          @click="handleRestore"
        >
          {{ text?.restore ?? "Restore" }}
        </tact-button>
        <tact-button
          v-if="props.fanMode !== 'always' && items.length > 1"
          size="xs"
          color="neutral"
          variant="outline"
          :prepend-icon="isFanned ? ChevronUp : ChevronDown"
          :aria-expanded="isFanned"
          @click="handleToggleExpand"
        >
          {{ isFanned ? (text?.stack ?? "Stack") : (text?.fanOut ?? "Fan out") }}
        </tact-button>
      </div>
    </div>

    <motion-config reduced-motion="user">
      <div
        v-if="items.length === 0"
        class="border-border-200 bg-surface-50/70 text-fg-500 flex flex-col items-center justify-center gap-1.5 rounded-(--ui-card-radius) border border-dashed py-8 text-center text-xs"
      >
        <bell
          class="text-fg-400 size-5"
          aria-hidden="true"
        />
        <span>{{ props.emptyText ?? text?.empty ?? "All caught up" }}</span>
      </div>

      <div
        v-else
        class="relative transition-[min-height] duration-(--ui-dur) ease-(--ui-ease)"
        :class="isFanned ? 'flex flex-col gap-2' : ''"
        :style="isFanned ? undefined : { minHeight: `${collapsedHeightPx}px` }"
      >
        <animate-presence>
          <motion
            v-for="(item, index) in visibleItems"
            :key="item.id"
            as="div"
            class="border-border-200 bg-surface hover:border-primary/40 flex w-full items-start justify-between gap-3 rounded-(--ui-card-radius) border p-3.5 shadow-2 transition-colors"
            :class="isFanned ? 'relative' : 'absolute inset-x-0 top-0 origin-top'"
            :style="{ zIndex: visibleItems.length - index }"
            :initial="{ opacity: 0, y: -12, scale: 0.96 }"
            :animate="isFanned ? fannedAnimate(index) : collapsedAnimate(index)"
            :exit="{ opacity: 0, x: 48, scale: 0.94 }"
            :while-hover="isFanned ? { rotate: 0, scale: 1.01 } : undefined"
            :transition="{ type: 'spring', stiffness: 320, damping: 28 }"
          >
            <button
              type="button"
              class="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5 text-start focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              :class="isCovered(index) ? 'invisible' : ''"
              @click="() => handleCardClick(item)"
            >
              <span
                class="mt-1.5 size-2 shrink-0 rounded-full bg-(--tone)"
                :style="toneStyle(item.color ?? 'primary')"
                :class="colorClasses[item.color ?? 'primary']"
                aria-hidden="true"
              />
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                  <p class="text-fg truncate text-sm font-semibold">
                    {{ item.title }}
                  </p>
                  <span
                    v-if="item.meta"
                    class="text-fg-500 shrink-0 text-[11px] tabular-nums"
                  >
                    {{ item.meta }}
                  </span>
                </div>
                <p
                  v-if="item.subtitle"
                  class="text-fg-500 mt-0.5 line-clamp-2 text-xs"
                >
                  {{ item.subtitle }}
                </p>
              </div>
            </button>

            <tact-button
              v-if="props.dismissible && (isFanned || index === 0)"
              size="xs"
              color="neutral"
              variant="ghost"
              :icon="X"
              :aria-label="dismissLabel(item)"
              :title="dismissLabel(item)"
              @click.stop="() => handleDismiss(item)"
            />
          </motion>
        </animate-presence>
      </div>

      <p
        v-if="!isFanned && hiddenCount > 0"
        class="text-fg-500 mt-2 text-center text-[11px]"
      >
        {{ formatMessage(text?.more ?? "+{count} more in stack", { count: hiddenCount }) }}
      </p>
    </motion-config>
  </div>
</template>
