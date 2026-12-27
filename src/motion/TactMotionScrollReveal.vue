<script setup lang="ts">
import { Motion, MotionConfig } from "motion-v"
import { computed, onMounted, ref } from "vue"
import {
  type MotionDurationToken,
  type MotionPresetName,
  motionPresets,
  readMotionDuration
} from "./presets"

const props = withDefaults(
  defineProps<{
    preset?: MotionPresetName
    duration?: MotionDurationToken | number
    delay?: number
    once?: boolean
    amount?: "some" | "all" | number
  }>(),
  {
    preset: "fadeUp",
    duration: undefined,
    delay: 0,
    once: true,
    amount: "some"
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

const viewportOptions = computed(() => ({
  once: props.once,
  amount: props.amount
}))

onMounted(() => {
  resolvedDuration.value = readMotionDuration(durationInput.value, hostRef.value)
})
</script>

<template>
  <div
    ref="hostRef"
    class="w-full min-w-0"
  >
    <motion-config reduced-motion="user">
      <motion
        as="div"
        :initial="activePreset.initial"
        :while-in-view="activePreset.animate"
        :in-view-options="viewportOptions"
        :transition="transition"
      >
        <slot />
      </motion>
    </motion-config>
  </div>
</template>
