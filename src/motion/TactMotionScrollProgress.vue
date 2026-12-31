<script setup lang="ts">
import { Motion, MotionConfig, useMotionValueEvent, useScroll, useSpring } from "motion-v"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { colorClasses, toneStyle } from "../lib/appearance"
import type { UiColor } from "../types"
import translations from "./messages.json"

export type MotionScrollProgressPosition = "top" | "bottom" | "inline"

const props = withDefaults(
  defineProps<{
    container?: HTMLElement | null
    position?: MotionScrollProgressPosition
    height?: number
    color?: UiColor
    stiffness?: number
    damping?: number
    showPercent?: boolean
    ariaLabel?: string
  }>(),
  {
    container: null,
    position: "top",
    height: 3,
    color: "primary",
    stiffness: 220,
    damping: 30,
    showPercent: false,
    ariaLabel: undefined
  }
)

const { messages } = useAddonConfig("motion", translations)

const percent = ref(0)

const { scrollYProgress } = useScroll(() => (props.container ? { container: props.container } : {}))

const springConfig = computed(() => ({
  stiffness: props.stiffness,
  damping: props.damping,
  restDelta: 0.001
}))

const scaleX = useSpring(scrollYProgress, springConfig)

useMotionValueEvent(scrollYProgress, "change", (latest) => {
  percent.value = Math.max(0, Math.min(100, Math.round(latest * 100)))
})

const wrapperClasses = computed(() => {
  if (props.position === "inline") return "sticky top-0 z-20 w-full"
  if (props.position === "bottom") return "fixed inset-x-0 bottom-0 z-40"
  return "fixed inset-x-0 top-0 z-40"
})

const barHeightStyle = computed(() => ({
  height: `${Math.max(2, props.height)}px`
}))
</script>

<template>
  <div
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="percent"
    :aria-label="props.ariaLabel ?? messages.motion?.progress ?? 'Reading progress'"
    :class="wrapperClasses"
    data-motion-scroll-progress
  >
    <motion-config reduced-motion="user">
      <div
        class="bg-border-200/70 relative w-full overflow-hidden"
        :style="[barHeightStyle, toneStyle(props.color)]"
        :class="colorClasses[props.color]"
      >
        <motion
          as="div"
          class="h-full w-full origin-left bg-(--tone)"
          :style="{ scaleX }"
        />
      </div>

      <div
        v-if="props.showPercent"
        class="mt-1.5 flex justify-end px-2"
      >
        <span
          class="border-border-200 bg-surface/90 text-fg-500 rounded-(--ui-badge-radius) border px-2 py-0.5 text-[11px] font-medium tabular-nums shadow-1 backdrop-blur-sm"
        >
          {{ percent }}%
        </span>
      </div>
    </motion-config>
  </div>
</template>
