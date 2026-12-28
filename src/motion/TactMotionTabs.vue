<script setup lang="ts">
import { AnimatePresence, Motion, MotionConfig } from "motion-v"
import { computed, useId } from "vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"

export interface MotionTabItem {
  value: string
  label: string
  description?: string
  badge?: string
}

const props = withDefaults(
  defineProps<{
    items: readonly MotionTabItem[]
    variant?: "pill" | "underline"
    layoutId?: string
    ariaLabel?: string
  }>(),
  {
    variant: "pill",
    layoutId: undefined,
    ariaLabel: undefined
  }
)

const { messages } = useUiKitConfig()

const activeValue = defineModel<string>({ default: "" })

const generatedId = `tact-motion-tabs-${useId()}`
const indicatorId = computed(() => props.layoutId ?? generatedId)

const currentValue = computed(() => activeValue.value || props.items[0]?.value || "")

const activeItem = computed(
  () => props.items.find((item) => item.value === currentValue.value) ?? props.items[0] ?? null
)

const handleSelect = (value: string) => {
  activeValue.value = value
}
</script>

<template>
  <motion-config reduced-motion="user">
    <div class="w-full min-w-0 space-y-3">
      <div
        role="tablist"
        :aria-label="props.ariaLabel ?? messages.motion?.tabs ?? 'Animated tabs'"
        class="relative inline-flex max-w-full flex-wrap items-center gap-1"
        :class="
          props.variant === 'pill'
            ? 'border-border-200 bg-surface-50 rounded-(--ui-radius-lg) border p-1'
            : 'border-border-200 w-full border-b'
        "
      >
        <button
          v-for="item in props.items"
          :key="item.value"
          type="button"
          role="tab"
          :aria-selected="currentValue === item.value"
          class="relative isolate z-10 inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
          :class="[
            props.variant === 'pill' ? 'rounded-(--ui-radius-md)' : 'pb-2.5',
            currentValue === item.value ? 'text-fg-900' : 'text-fg-500 hover:text-fg'
          ]"
          @click="() => handleSelect(item.value)"
        >
          <motion
            v-if="currentValue === item.value"
            as="span"
            aria-hidden="true"
            :layout-id="indicatorId"
            :transition="{ type: 'spring', stiffness: 420, damping: 32 }"
            class="pointer-events-none absolute"
            :class="
              props.variant === 'pill'
                ? 'bg-surface border-border-200/80 inset-0 -z-10 rounded-(--ui-radius-md) border shadow-1'
                : 'bg-primary inset-x-1 -bottom-px h-0.5 rounded-full'
            "
          />
          <span class="relative z-10">{{ item.label }}</span>
          <tact-status-badge
            v-if="item.badge"
            size="xxs"
            color="primary"
            variant="soft"
            class="relative z-10"
            :label="item.badge"
          />
        </button>
      </div>

      <animate-presence mode="wait">
        <motion
          v-if="activeItem"
          :key="activeItem.value"
          as="div"
          role="tabpanel"
          :initial="{ opacity: 0, y: 6 }"
          :animate="{ opacity: 1, y: 0 }"
          :exit="{ opacity: 0, y: -4 }"
          :transition="{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }"
        >
          <slot
            name="panel"
            :active="activeItem"
          >
            <div
              v-if="activeItem.description"
              class="border-border-200 bg-surface rounded-(--ui-card-radius) border p-4"
            >
              <p class="text-fg text-sm font-semibold">{{ activeItem.label }}</p>
              <p class="text-fg-500 mt-1 text-xs leading-relaxed">
                {{ activeItem.description }}
              </p>
            </div>
          </slot>
        </motion>
      </animate-presence>
    </div>
  </motion-config>
</template>
