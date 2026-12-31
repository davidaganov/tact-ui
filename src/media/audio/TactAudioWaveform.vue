<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, toRef, watch } from "vue"
import { AlertCircle, AudioLines, Pause, Play, RotateCcw, Volume2, VolumeX } from "@lucide/vue"
import TactButton from "../../components/ui/TactButton.vue"
import TactIcon from "../../components/ui/TactIcon.vue"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import { useAudioLabels } from "./config"
import type {
  AudioErrorPayload,
  AudioMediaSource,
  AudioReadyPayload,
  AudioTimePayload
} from "./types"
import {
  decodeAudioPeaks,
  formatAudioTime,
  normalizePeaks,
  pointerPositionToTime,
  useAudioObjectUrl
} from "./waveform"

const props = withDefaults(
  defineProps<{
    src?: AudioMediaSource
    peaks?: number[]
    duration?: number
    title?: string
    variant?: "card" | "compact"
    barCount?: number
    barStyle?: "mirror" | "bottom" | "thin"
    barRadius?: "full" | "sm" | "none"
    color?: "primary" | "secondary" | "neutral"
    playButtonVariant?: "solid" | "soft" | "outline" | "ghost"
    timeDisplay?: "elapsed-total" | "remaining" | "elapsed" | "none"
    height?: number
    decodeOnLoad?: boolean
    maxDecodeBytes?: number
    maxDecodeDuration?: number
    playbackRates?: number[]
    showSpeed?: boolean
    showVolume?: boolean
    loop?: boolean
    preload?: "none" | "metadata" | "auto"
    crossOrigin?: "anonymous" | "use-credentials"
    disabled?: boolean
    readonly?: boolean
    loading?: boolean
    ui?: UiParts<"AudioWaveform">
  }>(),
  {
    src: null,
    peaks: undefined,
    duration: undefined,
    title: undefined,
    variant: "card",
    barCount: 48,
    barStyle: "mirror",
    barRadius: "full",
    color: "primary",
    playButtonVariant: "solid",
    timeDisplay: "elapsed-total",
    height: 36,
    decodeOnLoad: false,
    maxDecodeBytes: 25 * 1024 * 1024,
    maxDecodeDuration: 600,
    playbackRates: () => [1, 1.25, 1.5, 2],
    showSpeed: true,
    showVolume: false,
    loop: false,
    preload: "metadata",
    crossOrigin: undefined,
    disabled: false,
    readonly: false,
    loading: false,
    ui: undefined
  }
)

const currentTime = defineModel<number>("currentTime", { default: 0 })
const paused = defineModel<boolean>("paused", { default: true })
const playbackRate = defineModel<number>("playbackRate", { default: 1 })

const emit = defineEmits<{
  ready: [payload: AudioReadyPayload]
  error: [payload: AudioErrorPayload]
  timeupdate: [payload: AudioTimePayload]
  ended: []
  play: []
  pause: []
  peaksReady: [peaks: number[]]
}>()

const labels = useAudioLabels()
const { resolvedUrl } = useAudioObjectUrl(toRef(props, "src"))

const audioRef = ref<HTMLAudioElement | null>(null)
const waveRef = ref<HTMLElement | null>(null)
const detectedDuration = ref(props.duration ?? 0)
const decodedPeaks = ref<number[] | null>(null)
const isDecoding = ref(false)
const isMuted = ref(false)
const isSeeking = ref(false)
const errorState = ref<AudioErrorPayload | null>(null)
const reloadKey = ref(0)

let decodeController: AbortController | null = null
let decodeAttempted = false

const effectiveDuration = computed(() =>
  detectedDuration.value > 0 ? detectedDuration.value : (props.duration ?? 0)
)
const progress = computed(() =>
  effectiveDuration.value > 0
    ? Math.max(0, Math.min(1, currentTime.value / effectiveDuration.value))
    : 0
)
const bars = computed(() => {
  if (props.peaks?.length) return normalizePeaks(props.peaks, props.barCount)
  if (decodedPeaks.value?.length) return normalizePeaks(decodedPeaks.value, props.barCount)
  return normalizePeaks([], props.barCount)
})
const activeBarIndex = computed(() => Math.floor(progress.value * bars.value.length))
const canInteract = computed(
  () => !props.disabled && !props.loading && Boolean(resolvedUrl.value) && !errorState.value
)
const formattedCurrent = computed(() => formatAudioTime(currentTime.value))
const formattedDuration = computed(() => formatAudioTime(effectiveDuration.value))
const formattedRemaining = computed(
  () => `-${formatAudioTime(Math.max(0, effectiveDuration.value - currentTime.value))}`
)
const formattedTime = computed(() => {
  if (props.timeDisplay === "none") return ""
  if (props.timeDisplay === "elapsed") return formattedCurrent.value
  if (props.timeDisplay === "remaining") return formattedRemaining.value
  return `${formattedCurrent.value} / ${formattedDuration.value}`
})
const formattedRate = computed(() => `${playbackRate.value}x`)
const activeBarClass = computed(() => {
  if (props.color === "secondary") return "fill-secondary"
  if (props.color === "neutral") return "fill-fg"
  return "fill-primary"
})
const barWidth = computed(() => (props.barStyle === "thin" ? 1.8 : 2.6))
const barRadiusValue = computed(() => {
  if (props.barRadius === "none") return 0
  if (props.barRadius === "sm") return 0.6
  return barWidth.value / 2
})
const svgViewBox = computed(() => `0 0 ${bars.value.length * 4} 100`)
const barRects = computed(() =>
  bars.value.map((peak, index) => {
    const h = Math.max(16, Math.round(peak * 96))
    const y = props.barStyle === "bottom" ? 100 - h : (100 - h) / 2
    const x = index * 4 + (4 - barWidth.value) / 2
    return { x, y, h, active: index <= activeBarIndex.value && currentTime.value > 0 }
  })
)

const cancelDecode = () => {
  decodeController?.abort()
  decodeController = null
  isDecoding.value = false
}

const decodeWaveform = async () => {
  if (props.peaks?.length || !props.src || isDecoding.value || decodeAttempted) return
  decodeAttempted = true
  cancelDecode()
  const controller = new AbortController()
  decodeController = controller
  isDecoding.value = true
  try {
    const result = await decodeAudioPeaks(props.src, {
      barCount: props.barCount,
      maxDecodeBytes: props.maxDecodeBytes,
      maxDecodeDuration: props.maxDecodeDuration,
      signal: controller.signal
    })
    if (controller.signal.aborted) return
    decodedPeaks.value = result.peaks
    if (result.duration > 0) detectedDuration.value = result.duration
    emit("peaksReady", result.peaks)
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return
    const code =
      err instanceof Error && err.message.startsWith("DECODE_LIMIT") ? "decode-limit" : "decode"
    emit("error", {
      code,
      message: labels.value.decodeError,
      recoverable: true
    })
  } finally {
    if (decodeController === controller) {
      decodeController = null
      isDecoding.value = false
    }
  }
}

const play = async () => {
  const el = audioRef.value
  if (!el || props.disabled || !resolvedUrl.value) return
  if (!props.peaks?.length && !decodedPeaks.value && !decodeAttempted) {
    void decodeWaveform()
  }
  try {
    await el.play()
  } catch (err) {
    const blocked = err instanceof DOMException && err.name === "NotAllowedError"
    paused.value = true
    emit("error", {
      code: blocked ? "autoplay-blocked" : "unknown",
      message: labels.value.loadError,
      recoverable: true
    })
  }
}

const pause = () => {
  audioRef.value?.pause()
}

const togglePlay = () => {
  if (!canInteract.value) return
  if (paused.value) void play()
  else pause()
}

const seek = (seconds: number) => {
  if (!canInteract.value || props.readonly) return
  const max = effectiveDuration.value
  const clamped = Math.max(0, Math.min(max, seconds))
  currentTime.value = clamped
  if (audioRef.value) audioRef.value.currentTime = clamped
  emit("timeupdate", {
    currentTime: clamped,
    duration: max,
    progress: max > 0 ? clamped / max : 0
  })
}

const cycleSpeed = () => {
  if (props.disabled || !props.playbackRates.length) return
  const idx = props.playbackRates.indexOf(playbackRate.value)
  const next = props.playbackRates[(idx + 1) % props.playbackRates.length] ?? 1
  playbackRate.value = next
  if (audioRef.value) audioRef.value.playbackRate = next
}

const toggleMute = () => {
  if (props.disabled) return
  isMuted.value = !isMuted.value
  if (audioRef.value) audioRef.value.muted = isMuted.value
}

const retry = () => {
  errorState.value = null
  decodeAttempted = false
  reloadKey.value += 1
  audioRef.value?.load()
}

const handleLoadedMetadata = () => {
  const el = audioRef.value
  if (!el) return
  if (Number.isFinite(el.duration) && el.duration > 0) {
    detectedDuration.value = el.duration
  }
  el.playbackRate = playbackRate.value
  el.muted = isMuted.value
  errorState.value = null
  emit("ready", { duration: effectiveDuration.value, peaks: bars.value })
}

const handleTimeUpdate = () => {
  const el = audioRef.value
  if (!el || isSeeking.value) return
  currentTime.value = el.currentTime
  emit("timeupdate", {
    currentTime: el.currentTime,
    duration: effectiveDuration.value,
    progress: effectiveDuration.value > 0 ? el.currentTime / effectiveDuration.value : 0
  })
}

const handlePlay = () => {
  paused.value = false
  emit("play")
}

const handlePause = () => {
  paused.value = true
  emit("pause")
}

const handleEnded = () => {
  paused.value = true
  emit("ended")
}

const handleAudioError = () => {
  const payload: AudioErrorPayload = {
    code: "decode",
    message: labels.value.loadError,
    recoverable: true
  }
  errorState.value = payload
  paused.value = true
  emit("error", payload)
}

const seekFromPointer = (event: PointerEvent) => {
  const target = waveRef.value
  if (!target || !canInteract.value || props.readonly) return
  const rect = target.getBoundingClientRect()
  const next = pointerPositionToTime(event.clientX, rect.left, rect.width, effectiveDuration.value)
  seek(next)
}

const handleWavePointerDown = (event: PointerEvent) => {
  if (!canInteract.value || props.readonly) return
  isSeeking.value = true
  ;(event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId)
  seekFromPointer(event)
}

const handleWavePointerMove = (event: PointerEvent) => {
  if (isSeeking.value) seekFromPointer(event)
}

const handleWavePointerUp = (event: PointerEvent) => {
  if (!isSeeking.value) return
  isSeeking.value = false
  ;(event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(event.pointerId)
}

const handleWaveKeydown = (event: KeyboardEvent) => {
  if (!canInteract.value || props.readonly) return
  if (event.key === "ArrowLeft") {
    event.preventDefault()
    seek(currentTime.value - 5)
  } else if (event.key === "ArrowRight") {
    event.preventDefault()
    seek(currentTime.value + 5)
  } else if (event.key === "Home") {
    event.preventDefault()
    seek(0)
  } else if (event.key === "End") {
    event.preventDefault()
    seek(effectiveDuration.value)
  }
}

const handleRootKeydown = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement | null
  if (
    target &&
    (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT")
  ) {
    return
  }
  if (!canInteract.value) return
  if (event.key === " " || event.key === "k" || event.key === "K") {
    event.preventDefault()
    togglePlay()
  } else if (event.key === "m" || event.key === "M") {
    event.preventDefault()
    toggleMute()
  }
}

watch(
  () => props.src,
  () => {
    cancelDecode()
    decodedPeaks.value = null
    decodeAttempted = false
    errorState.value = null
    currentTime.value = 0
    paused.value = true
    detectedDuration.value = props.duration ?? 0
    if (props.decodeOnLoad && props.src && !props.peaks?.length && typeof window !== "undefined") {
      void decodeWaveform()
    }
  }
)

watch(
  () => props.duration,
  (next) => {
    if (next !== undefined && next > 0 && detectedDuration.value === 0) {
      detectedDuration.value = next
    }
  }
)

defineExpose({
  play,
  pause,
  togglePlay,
  seek,
  decodeWaveform,
  retry
})

onMounted(() => {
  if (props.decodeOnLoad && props.src && !props.peaks?.length) {
    void decodeWaveform()
  }
})

onBeforeUnmount(() => {
  cancelDecode()
  audioRef.value?.pause()
})
</script>

<template>
  <div
    role="region"
    tabindex="0"
    :aria-label="props.title ?? labels.player"
    :data-variant="props.variant"
    :data-disabled="props.disabled || undefined"
    :data-readonly="props.readonly || undefined"
    :class="
      cn(
        'flex w-full min-w-0 max-w-full flex-col gap-2 overflow-hidden text-fg outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
        props.variant === 'card' ? 'ui-panel rounded-(--ui-card-radius) p-3' : 'w-full',
        props.disabled && 'opacity-60',
        props.ui?.root
      )
    "
    @keydown="handleRootKeydown"
  >
    <div
      v-if="props.loading"
      class="flex w-full flex-col gap-2"
      aria-busy="true"
    >
      <div
        v-if="props.title"
        class="h-4 w-32 animate-pulse rounded-(--ui-radius-xs) bg-surface-100"
      />
      <div class="flex items-center gap-2.5">
        <div
          class="size-(--ui-control-h-sm) shrink-0 animate-pulse rounded-(--ui-radius) bg-surface-100"
        />
        <div
          class="min-w-24 flex-1 animate-pulse rounded-(--ui-radius) bg-surface-100"
          :style="{ height: `${props.height}px` }"
        />
        <div class="h-4 w-16 shrink-0 animate-pulse rounded-(--ui-radius-xs) bg-surface-100" />
      </div>
    </div>

    <div
      v-else-if="!resolvedUrl"
      class="flex items-center gap-2 py-2 text-sm text-fg-500"
    >
      <tact-icon
        :icon="AudioLines"
        :size="16"
      />
      <span>{{ labels.empty }}</span>
    </div>

    <div
      v-else-if="errorState"
      role="alert"
      class="flex items-center justify-between gap-2 rounded-(--ui-radius) border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger-ink"
    >
      <div class="flex items-center gap-2">
        <tact-icon
          :icon="AlertCircle"
          :size="15"
        />
        <span>{{ errorState.message }}</span>
      </div>
      <tact-button
        size="xs"
        variant="ghost"
        :prepend-icon="RotateCcw"
        @click="retry"
      >
        {{ labels.retry }}
      </tact-button>
    </div>

    <template v-else>
      <audio
        ref="audioRef"
        class="hidden"
        :key="reloadKey"
        :src="resolvedUrl"
        :loop="props.loop"
        :muted="isMuted"
        :preload="props.preload"
        :crossorigin="props.crossOrigin"
        @loadedmetadata="handleLoadedMetadata"
        @timeupdate="handleTimeUpdate"
        @play="handlePlay"
        @pause="handlePause"
        @ended="handleEnded"
        @error="handleAudioError"
      />

      <div
        v-if="props.title"
        class="truncate text-xs font-medium text-fg-700"
      >
        {{ props.title }}
      </div>

      <div
        :class="cn('flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5', props.ui?.controls)"
      >
        <slot name="leading" />

        <tact-button
          size="sm"
          icon
          class="shrink-0"
          :color="props.color"
          :variant="props.playButtonVariant"
          :disabled="!canInteract"
          :aria-label="paused ? labels.play : labels.pause"
          :title="paused ? labels.play : labels.pause"
          @click="togglePlay"
        >
          <tact-icon
            :icon="paused ? Play : Pause"
            :size="15"
          />
        </tact-button>

        <div
          ref="waveRef"
          role="slider"
          tabindex="0"
          :aria-label="labels.seek"
          :aria-valuemin="0"
          :aria-valuemax="Math.round(effectiveDuration)"
          :aria-valuenow="Math.round(currentTime)"
          :aria-valuetext="`${formattedCurrent} / ${formattedDuration}`"
          :aria-disabled="!canInteract || props.readonly"
          :style="{ height: `${props.height}px` }"
          :class="
            cn(
              'min-w-16 flex-1 cursor-pointer overflow-hidden rounded-(--ui-radius) px-0.5 outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
              props.ui?.waveform
            )
          "
          @pointerdown="handleWavePointerDown"
          @pointermove="handleWavePointerMove"
          @pointerup="handleWavePointerUp"
          @keydown="handleWaveKeydown"
        >
          <svg
            aria-hidden="true"
            class="block h-full w-full"
            preserveAspectRatio="none"
            :viewBox="svgViewBox"
          >
            <rect
              v-for="(bar, index) in barRects"
              :key="index"
              class="transition-[y,height,fill] duration-150 motion-reduce:transition-none"
              :class="bar.active ? activeBarClass : 'fill-border-300'"
              :x="bar.x"
              :y="bar.y"
              :width="barWidth"
              :height="bar.h"
              :rx="barRadiusValue"
            />
          </svg>
        </div>

        <div :class="cn('ml-auto flex shrink-0 items-center gap-1', props.ui?.meta)">
          <span
            v-if="formattedTime"
            class="font-mono text-xs tabular-nums text-fg-500"
          >
            {{ formattedTime }}
          </span>

          <tact-button
            v-if="props.showSpeed"
            size="xs"
            variant="ghost"
            class="min-w-13 justify-center font-mono tabular-nums"
            :disabled="!canInteract"
            :aria-label="`${labels.speed}: ${formattedRate}`"
            :title="labels.speed"
            @click="cycleSpeed"
          >
            {{ formattedRate }}
          </tact-button>

          <tact-button
            v-if="props.showVolume"
            size="xs"
            variant="ghost"
            icon
            :disabled="props.disabled"
            :aria-label="isMuted ? labels.unmute : labels.mute"
            :title="isMuted ? labels.unmute : labels.mute"
            @click="toggleMute"
          >
            <tact-icon
              :icon="isMuted ? VolumeX : Volume2"
              :size="14"
            />
          </tact-button>

          <slot name="trailing" />
        </div>
      </div>
    </template>
  </div>
</template>
