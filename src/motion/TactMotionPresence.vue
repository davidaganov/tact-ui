<script setup lang="ts">
import { AnimatePresence, Motion, MotionConfig } from "motion-v"
import { computed, onMounted, ref } from "vue"
import {
  type MotionDurationToken,
  type MotionPresetName,
  motionPresets,
  readMotionDuration
} from "./presets"

const props = withDefaults(
  defineProps<{
    show?: boolean
    preset?: MotionPresetName
    duration?: MotionDurationToken | number
    delay?: number
    layout?: boolean
    layoutId?: string
    hoverLift?: boolean
    tag?: "div" | "section" | "article" | "span" | "aside" | "header" | "footer"
  }>(),
  {
    show: true,
    preset: "fadeUp",
    duration: undefined,
    delay: 0,
    layout: false,
    layoutId: undefined,
    hoverLift: false,
    tag: "div"
  }
)

const hostRef = ref<HTMLElement | null>(null)
const durationInput = computed(() => props.duration ?? "normal")
const resolvedDuration = ref(readMotionDuration(durationInput.value))

const activePreset = computed(() => motionPresets[props.preset])

const transition = computed(() => ({
  duration: typeof props.duration === "number" ? props.duration : resolvedDuration.value,
  delay: props.delay,
  ease: [0.22, 1, 0.36, 1] as [number, number, number, number]
}))

const hoverEffect = computed(() => (props.hoverLift ? { y: -2 } : undefined))

onMounted(() => {
  resolvedDuration.value = readMotionDuration(durationInput.value, hostRef.value)
})
</script>

<template>
  <div
    ref="hostRef"
    class="min-w-0"
  >
    <motion-config reduced-motion="user">
      <animate-presence mode="wait">
        <motion
          v-if="props.show"
          :as="props.tag"
          :initial="activePreset.initial"
          :animate="activePreset.animate"
          :exit="activePreset.exit"
          :transition="transition"
          :layout="props.layout"
          :layout-id="props.layoutId"
          :while-hover="hoverEffect"
        >
          <slot />
        </motion>
      </animate-presence>
    </motion-config>
  </div>
</template>
