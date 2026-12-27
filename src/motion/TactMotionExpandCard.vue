<script setup lang="ts">
import { AnimatePresence, Motion, MotionConfig } from "motion-v"
import { ChevronDown } from "@lucide/vue"
import TactStatusBadge from "../components/ui/TactStatusBadge.vue"

const props = withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    badge?: string
    details?: string
    highlights?: readonly string[]
  }>(),
  {
    subtitle: undefined,
    badge: undefined,
    details: undefined,
    highlights: () => []
  }
)

const expanded = defineModel<boolean>("expanded", { default: false })

const handleToggle = () => {
  expanded.value = !expanded.value
}
</script>

<template>
  <motion-config reduced-motion="user">
    <motion
      as="div"
      layout
      :transition="{ type: 'spring', stiffness: 360, damping: 30 }"
      class="border-border-200 bg-surface hover:border-primary/40 w-full min-w-0 overflow-hidden rounded-(--ui-card-radius) border shadow-1"
    >
      <button
        type="button"
        class="flex w-full cursor-pointer items-center justify-between gap-3 p-4 text-start focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
        :aria-expanded="expanded"
        @click="handleToggle"
      >
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-fg text-sm font-semibold">{{ props.title }}</span>
            <tact-status-badge
              v-if="props.badge"
              size="xxs"
              color="primary"
              variant="soft"
              :label="props.badge"
            />
          </div>
          <p
            v-if="props.subtitle"
            class="text-fg-500 mt-0.5 text-xs"
          >
            {{ props.subtitle }}
          </p>
        </div>

        <motion
          as="span"
          :animate="{ rotate: expanded ? 180 : 0 }"
          :transition="{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }"
          class="text-fg-500 shrink-0"
          aria-hidden="true"
        >
          <chevron-down class="size-4" />
        </motion>
      </button>

      <animate-presence>
        <motion
          v-if="expanded"
          as="div"
          :initial="{ opacity: 0, height: 0 }"
          :animate="{ opacity: 1, height: 'auto' }"
          :exit="{ opacity: 0, height: 0 }"
          :transition="{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }"
          class="overflow-hidden"
        >
          <div class="border-border-100 space-y-2.5 border-t px-4 pt-3 pb-4">
            <slot>
              <p
                v-if="props.details"
                class="text-fg-500 text-xs leading-relaxed"
              >
                {{ props.details }}
              </p>
              <ul
                v-if="props.highlights.length"
                class="flex flex-wrap gap-1.5"
              >
                <li
                  v-for="item in props.highlights"
                  :key="item"
                >
                  <tact-status-badge
                    size="xxs"
                    color="neutral"
                    variant="outline"
                    :label="item"
                  />
                </li>
              </ul>
            </slot>
          </div>
        </motion>
      </animate-presence>
    </motion>
  </motion-config>
</template>
