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

const confirmRemoval = () => {
  clearTimers()
  active.value = false
  emit("confirm")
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

  removeTimer = setTimeout(confirmRemoval, durationMs)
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

// Closing the dialog or leaving the page is not an undo: the user has already asked for the removal.
// The timer tells whether it is still pending; `active` may lag behind when the parent drops the tile.
onBeforeUnmount(() => {
  if (removeTimer) confirmRemoval()
})
</script>

<template>
  <button
    v-if="active"
    type="button"
    class="bg-fg text-surface absolute inset-0 z-20 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-[inherit] px-2 transition-colors hover:bg-fg-700 focus-visible:ring-2 focus-visible:ring-surface focus-visible:ring-inset focus-visible:outline-none"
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
          stroke="currentColor"
          stroke-opacity=".3"
          stroke-width="3"
        />
        <circle
          cx="18"
          cy="18"
          r="16"
          fill="none"
          stroke="currentColor"
          stroke-width="3"
          stroke-linecap="round"
          :stroke-dasharray="CIRCLE_CIRCUMFERENCE"
          :stroke-dashoffset="progressOffset"
        />
      </svg>
      <span class="absolute text-xs font-semibold">{{ secondsLeft }}</span>
    </div>
    <span class="text-center text-xs leading-tight wrap-anywhere">
      {{ messages.media.clickToUndo }}
    </span>
  </button>
</template>
