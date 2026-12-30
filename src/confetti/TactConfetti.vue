<script setup lang="ts">
import { ref } from "vue"
import { cn } from "../lib/cn"
import type { UiParts } from "../types"
import type { ConfettiFireOptions, ConfettiOrigin } from "./types"
import { useTactConfetti } from "./useTactConfetti"

const props = withDefaults(
  defineProps<{
    colors?: string[]
    count?: number
    spread?: number
    duration?: number
    origin?: Partial<ConfettiOrigin>
    maxParticles?: number
    maxDuration?: number
    respectReducedMotion?: boolean
    ui?: UiParts<"Confetti">
  }>(),
  {
    colors: undefined,
    count: 70,
    spread: 70,
    duration: 2400,
    origin: () => ({ x: 0.5, y: 0.6 }),
    maxParticles: 240,
    maxDuration: 5000,
    respectReducedMotion: true,
    ui: undefined
  }
)

const containerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const activeBursts = ref(0)

const controller = useTactConfetti({
  container: containerRef,
  canvas: canvasRef,
  colors: props.colors,
  count: props.count,
  spread: props.spread,
  duration: props.duration,
  origin: props.origin,
  maxParticles: props.maxParticles,
  maxDuration: props.maxDuration,
  respectReducedMotion: props.respectReducedMotion
})

const fire = async (overrides?: ConfettiFireOptions) => {
  activeBursts.value += 1
  try {
    await controller.fire({
      colors: overrides?.colors ?? props.colors,
      count: overrides?.count ?? props.count,
      spread: overrides?.spread ?? props.spread,
      duration: overrides?.duration ?? props.duration,
      origin: overrides?.origin ?? props.origin,
      angle: overrides?.angle,
      startVelocity: overrides?.startVelocity,
      gravity: overrides?.gravity,
      scalar: overrides?.scalar
    })
  } finally {
    activeBursts.value = Math.max(0, activeBursts.value - 1)
  }
}

const reset = () => {
  activeBursts.value = 0
  controller.reset()
}

defineExpose({ fire, reset })
</script>

<template>
  <div
    ref="containerRef"
    data-ui-confetti
    :class="cn('relative overflow-hidden', props.ui?.root)"
  >
    <slot
      :fire="fire"
      :reset="reset"
    />
    <canvas
      ref="canvasRef"
      aria-hidden="true"
      :class="
        cn(
          'pointer-events-none absolute inset-0 z-10 h-full w-full',
          activeBursts === 0 && 'invisible',
          props.ui?.canvas
        )
      "
    />
  </div>
</template>
