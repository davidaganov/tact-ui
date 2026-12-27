<script setup lang="ts">
import { Motion, MotionConfig } from "motion-v"
import { computed, ref } from "vue"

const props = withDefaults(
  defineProps<{
    tilt3d?: boolean
    spotlight?: boolean
    hoverLift?: boolean
    pressScale?: boolean
    maxTilt?: number
  }>(),
  {
    tilt3d: true,
    spotlight: true,
    hoverLift: true,
    pressScale: true,
    maxTilt: 8
  }
)

const cardRef = ref<HTMLElement | null>(null)
const rotateX = ref(0)
const rotateY = ref(0)
const spotX = ref(50)
const spotY = ref(50)
const hovered = ref(false)

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)

const animateTarget = computed(() => {
  if (!hovered.value || prefersReducedMotion()) {
    return { rotateX: 0, rotateY: 0, y: 0 }
  }
  return {
    rotateX: props.tilt3d ? rotateX.value : 0,
    rotateY: props.tilt3d ? rotateY.value : 0,
    y: props.hoverLift ? -3 : 0
  }
})

const pressEffect = computed(() => (props.pressScale ? { scale: 0.985 } : undefined))

const spotlightStyle = computed(() => {
  if (!props.spotlight || !hovered.value) return { opacity: "0" }
  return {
    opacity: "1",
    background: `radial-gradient(240px circle at ${spotX.value}% ${spotY.value}%, color-mix(in srgb, var(--ui-primary) 16%, transparent), transparent 72%)`
  }
})

const handlePointerMove = (event: PointerEvent) => {
  const el = cardRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  if (!rect.width || !rect.height) return
  const px = (event.clientX - rect.left) / rect.width
  const py = (event.clientY - rect.top) / rect.height
  spotX.value = Math.round(px * 100)
  spotY.value = Math.round(py * 100)
  rotateY.value = (px - 0.5) * props.maxTilt * 2
  rotateX.value = (0.5 - py) * props.maxTilt * 2
}

const handlePointerEnter = () => {
  hovered.value = true
}

const handlePointerLeave = () => {
  hovered.value = false
  rotateX.value = 0
  rotateY.value = 0
}
</script>

<template>
  <motion-config reduced-motion="user">
    <div
      ref="cardRef"
      class="w-full min-w-0 [perspective:900px]"
      @pointerenter="handlePointerEnter"
      @pointermove="handlePointerMove"
      @pointerleave="handlePointerLeave"
    >
      <motion
        as="div"
        :animate="animateTarget"
        :while-press="pressEffect"
        :transition="{ type: 'spring', stiffness: 320, damping: 24 }"
        class="border-border-200 bg-surface hover:border-primary/40 relative overflow-hidden rounded-(--ui-card-radius) border p-4 shadow-1 transition-shadow duration-(--ui-dur-fast) hover:shadow-2"
      >
        <div
          aria-hidden="true"
          class="pointer-events-none absolute inset-0 transition-opacity duration-(--ui-dur-normal)"
          :style="spotlightStyle"
        />
        <div class="relative z-10">
          <slot />
        </div>
      </motion>
    </div>
  </motion-config>
</template>
