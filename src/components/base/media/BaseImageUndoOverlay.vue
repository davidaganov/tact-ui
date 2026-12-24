<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"

const CIRCLE_RADIUS = 16
const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS

const active = defineModel<boolean>({ default: false })

const props = withDefaults(
  defineProps<{
    delaySeconds?: number
  }>(),
  {
    delaySeconds: 3
  }
)

const emit = defineEmits<{
  (e: "confirm"): void
}>()

const { messages } = useUiKitConfig()

const secondsLeft = ref(props.delaySeconds)
const progressOffset = ref(0)

let removeTimer: ReturnType<typeof setTimeout> | null = null
let rafId: number | null = null

const clearTimers = () => {
  if (removeTimer) {
    clearTimeout(removeTimer)
    removeTimer = null
  }
  if (rafId !== null) {
    cancelAnimationFrame(rafId)
    rafId = null
  }
}

const startCountdown = () => {
  clearTimers()

  const durationMs = props.delaySeconds * 1000
  const startedAt = performance.now()

  const tick = (now: number) => {
    const elapsed = Math.min(durationMs, now - startedAt)
    const remainingMs = durationMs - elapsed

    progressOffset.value = CIRCLE_CIRCUMFERENCE * (elapsed / durationMs)
    secondsLeft.value = Math.max(1, Math.ceil(remainingMs / 1000))

    if (elapsed < durationMs) {
      rafId = requestAnimationFrame(tick)
    }
  }

  progressOffset.value = 0
  secondsLeft.value = props.delaySeconds
  rafId = requestAnimationFrame(tick)

  removeTimer = setTimeout(() => {
    clearTimers()
    active.value = false
    emit("confirm")
  }, durationMs)
}

const handleUndo = () => {
  clearTimers()
  active.value = false
  secondsLeft.value = props.delaySeconds
  progressOffset.value = 0
}

watch(active, (isActive) => {
  if (isActive) {
    startCountdown()
  } else {
    clearTimers()
  }
})

onBeforeUnmount(clearTimers)
</script>

<template>
  <button
    v-if="active"
    type="button"
    class="bg-fg/80 absolute inset-0 z-20 flex cursor-pointer flex-col items-center justify-center gap-1"
    :aria-label="messages.media.clickToUndo"
    @click.stop="handleUndo"
  >
    <div class="relative flex size-8 items-center justify-center">
      <svg
        class="size-8 -rotate-90"
        viewBox="0 0 36 36"
      >
        <circle
          cx="18"
          cy="18"
          r="16"
          fill="none"
          stroke="rgba(255,255,255,0.3)"
          stroke-width="3"
        />
        <circle
          cx="18"
          cy="18"
          r="16"
          fill="none"
          stroke="white"
          stroke-width="3"
          stroke-linecap="round"
          :stroke-dasharray="CIRCLE_CIRCUMFERENCE"
          :stroke-dashoffset="progressOffset"
        />
      </svg>
      <span class="absolute text-xs font-semibold text-white">{{ secondsLeft }}</span>
    </div>
    <span class="text-center text-[10px] leading-tight text-white">
      {{ messages.media.clickToUndo }}
    </span>
  </button>
</template>
