<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, toRef, watch } from "vue"
import {
  AlertCircle,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RotateCcw,
  Subtitles,
  Video,
  Volume2,
  VolumeX
} from "@lucide/vue"
import TactButton from "../../components/ui/TactButton.vue"
import TactIcon from "../../components/ui/TactIcon.vue"
import TactPopover from "../../components/ui/TactPopover.vue"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import { useVideoLabels } from "./config"
import type {
  VideoChapter,
  VideoErrorPayload,
  VideoMediaSource,
  VideoReadyPayload,
  VideoSubtitleTrack,
  VideoTimePayload
} from "./types"
import {
  findActiveChapter,
  formatVideoTime,
  resolveVideoErrorCode,
  useVideoObjectUrl
} from "./utils"

const props = withDefaults(
  defineProps<{
    src?: VideoMediaSource
    poster?: string
    title?: string
    autoplay?: boolean
    loop?: boolean
    muted?: boolean
    playsinline?: boolean
    preload?: "none" | "metadata" | "auto"
    crossOrigin?: "anonymous" | "use-credentials"
    playbackRates?: number[]
    subtitles?: VideoSubtitleTrack[]
    chapters?: VideoChapter[]
    aspectRatio?: string
    disabled?: boolean
    readonly?: boolean
    loading?: boolean
    showControls?: boolean
    allowPip?: boolean
    allowFullscreen?: boolean
    ui?: UiParts<"VideoPlayer">
  }>(),
  {
    src: null,
    poster: undefined,
    title: undefined,
    autoplay: false,
    loop: false,
    muted: false,
    playsinline: true,
    preload: "metadata",
    crossOrigin: undefined,
    playbackRates: () => [0.5, 0.75, 1, 1.25, 1.5, 2],
    subtitles: () => [],
    chapters: () => [],
    aspectRatio: "16 / 9",
    disabled: false,
    readonly: false,
    loading: false,
    showControls: true,
    allowPip: true,
    allowFullscreen: true,
    ui: undefined
  }
)

const currentTime = defineModel<number>("currentTime", { default: 0 })
const paused = defineModel<boolean>("paused", { default: true })
const volume = defineModel<number>("volume", { default: 1 })
const playbackRate = defineModel<number>("playbackRate", { default: 1 })

const emit = defineEmits<{
  ready: [payload: VideoReadyPayload]
  error: [payload: VideoErrorPayload]
  timeupdate: [payload: VideoTimePayload]
  ended: []
  play: []
  pause: []
  chapterChange: [chapter: VideoChapter | null]
}>()

const labels = useVideoLabels()
const { resolvedUrl } = useVideoObjectUrl(toRef(props, "src"))

const rootRef = ref<HTMLElement | null>(null)
const videoRef = ref<HTMLVideoElement | null>(null)
const timelineRef = ref<HTMLElement | null>(null)
const duration = ref(0)
const isMuted = ref(props.muted)
const isFullscreen = ref(false)
const pipSupported = ref(false)
const fullscreenSupported = ref(false)
const activeSubtitle = ref<string | null>(
  props.subtitles.find((track) => track.default)?.srclang ?? null
)
const activeCueText = ref("")
const subtitlesOpen = ref(false)
const errorState = ref<VideoErrorPayload | null>(null)
const autoplayNotice = ref(false)
const reloadKey = ref(0)
const isSeeking = ref(false)

const progress = computed(() =>
  duration.value > 0 ? Math.max(0, Math.min(1, currentTime.value / duration.value)) : 0
)
const progressPercent = computed(() => `${(progress.value * 100).toFixed(2)}%`)
const activeChapter = computed(() => findActiveChapter(props.chapters, currentTime.value))
const canInteract = computed(
  () => !props.disabled && !props.loading && Boolean(resolvedUrl.value) && !errorState.value
)
const formattedCurrent = computed(() => formatVideoTime(currentTime.value))
const formattedDuration = computed(() => formatVideoTime(duration.value))
const formattedRate = computed(() => `${playbackRate.value}x`)
const chapterMarkers = computed(() => {
  if (!duration.value || !props.chapters.length) return []
  return props.chapters
    .filter((chapter) => chapter.startTime > 0 && chapter.startTime < duration.value)
    .map((chapter) => ({
      ...chapter,
      left: `${Math.min(100, Math.max(0, (chapter.startTime / duration.value) * 100))}%`
    }))
})

let boundTrack: TextTrack | null = null

const syncActiveCue = () => {
  if (!boundTrack?.activeCues?.length) {
    activeCueText.value = ""
    return
  }
  const lines: string[] = []
  for (let i = 0; i < boundTrack.activeCues.length; i++) {
    const cue = boundTrack.activeCues[i] as VTTCue | undefined
    if (cue?.text) lines.push(cue.text)
  }
  activeCueText.value = lines.join("\n")
}

const unbindTrack = () => {
  if (boundTrack) {
    boundTrack.removeEventListener("cuechange", syncActiveCue)
    boundTrack = null
  }
  activeCueText.value = ""
}

const applySubtitleTrack = (srclang: string | null) => {
  activeSubtitle.value = srclang
  unbindTrack()
  const el = videoRef.value
  if (!el?.textTracks) return
  for (let i = 0; i < el.textTracks.length; i++) {
    const track = el.textTracks[i]
    if (!track) continue
    if (srclang && track.language === srclang) {
      // Keep native rendering hidden so cues render inside our styled viewport overlay.
      track.mode = "hidden"
      boundTrack = track
      track.addEventListener("cuechange", syncActiveCue)
      syncActiveCue()
    } else {
      track.mode = "disabled"
    }
  }
}

const syncPlaybackRate = (rate: number) => {
  const safeRate = Math.max(0.25, Math.min(4, rate))
  playbackRate.value = safeRate
  if (videoRef.value) videoRef.value.playbackRate = safeRate
}

const play = async () => {
  const el = videoRef.value
  if (!el || props.disabled || !resolvedUrl.value) return
  autoplayNotice.value = false
  try {
    await el.play()
  } catch (err) {
    if (err instanceof DOMException && err.name === "NotAllowedError") {
      autoplayNotice.value = true
      paused.value = true
      emit("error", {
        code: "autoplay-blocked",
        message: labels.value.autoplayBlocked,
        recoverable: true
      })
      return
    }
    const payload: VideoErrorPayload = {
      code: "unknown",
      message: err instanceof Error ? err.message : labels.value.loadError,
      recoverable: true
    }
    errorState.value = payload
    emit("error", payload)
  }
}

const pause = () => {
  videoRef.value?.pause()
}

const togglePlay = () => {
  if (!canInteract.value) return
  if (paused.value) void play()
  else pause()
}

const seek = (seconds: number) => {
  if (!canInteract.value || props.readonly) return
  const clamped = Math.max(0, Math.min(duration.value || 0, seconds))
  currentTime.value = clamped
  if (videoRef.value) videoRef.value.currentTime = clamped
  emit("timeupdate", {
    currentTime: clamped,
    duration: duration.value,
    progress: duration.value > 0 ? clamped / duration.value : 0
  })
}

const toggleMute = () => {
  if (props.disabled) return
  isMuted.value = !isMuted.value
  if (videoRef.value) videoRef.value.muted = isMuted.value
}

const cycleSpeed = () => {
  if (props.disabled || !props.playbackRates.length) return
  const idx = props.playbackRates.indexOf(playbackRate.value)
  const next = props.playbackRates[(idx + 1) % props.playbackRates.length] ?? 1
  syncPlaybackRate(next)
}

const togglePip = async () => {
  const el = videoRef.value
  if (!el || !pipSupported.value || props.disabled) return
  try {
    if (document.pictureInPictureElement === el) {
      await document.exitPictureInPicture()
    } else if (typeof el.requestPictureInPicture === "function") {
      await el.requestPictureInPicture()
    }
  } catch {
    // Browser may reject PiP outside direct gesture or without loaded video frames.
  }
}

const toggleFullscreen = async () => {
  const container = rootRef.value
  if (!container || !fullscreenSupported.value || props.disabled) return
  try {
    if (document.fullscreenElement === container) {
      await document.exitFullscreen()
    } else if (typeof container.requestFullscreen === "function") {
      await container.requestFullscreen()
    }
  } catch {
    // Fullscreen can be restricted by iframe permissions or browser policy.
  }
}

const retry = () => {
  errorState.value = null
  autoplayNotice.value = false
  reloadKey.value += 1
  videoRef.value?.load()
}

const resolveElementDuration = (el: HTMLVideoElement): number => {
  if (Number.isFinite(el.duration) && el.duration > 0) return el.duration
  if (el.seekable.length > 0) {
    const end = el.seekable.end(el.seekable.length - 1)
    if (Number.isFinite(end) && end > 0) return end
  }
  return 0
}

const handleLoadedMetadata = () => {
  const el = videoRef.value
  if (!el) return
  duration.value = resolveElementDuration(el)
  el.volume = Math.max(0, Math.min(1, volume.value))
  el.muted = isMuted.value
  el.playbackRate = playbackRate.value
  errorState.value = null
  applySubtitleTrack(activeSubtitle.value)
  emit("ready", {
    duration: duration.value,
    videoWidth: el.videoWidth,
    videoHeight: el.videoHeight
  })
  if (props.autoplay && !props.disabled) void play()
}

const handleDurationChange = () => {
  const el = videoRef.value
  if (!el) return
  const next = resolveElementDuration(el)
  if (next > 0) duration.value = next
}

const handleTimeUpdate = () => {
  const el = videoRef.value
  if (!el || isSeeking.value) return
  currentTime.value = el.currentTime
  emit("timeupdate", {
    currentTime: el.currentTime,
    duration: duration.value,
    progress: duration.value > 0 ? el.currentTime / duration.value : 0
  })
}

const handlePlay = () => {
  paused.value = false
  autoplayNotice.value = false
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

const handleVideoError = () => {
  const el = videoRef.value
  const code = resolveVideoErrorCode(el?.error ?? null)
  const message =
    code === "unsupported-codec" ? labels.value.unsupportedCodec : labels.value.loadError
  const payload: VideoErrorPayload = { code, message, recoverable: code !== "unsupported-codec" }
  errorState.value = payload
  paused.value = true
  emit("error", payload)
}

const seekFromPointer = (event: PointerEvent) => {
  const bar = timelineRef.value
  if (!bar || !canInteract.value || props.readonly) return
  const rect = bar.getBoundingClientRect()
  if (rect.width <= 0) return
  const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
  seek(ratio * duration.value)
}

const handleTimelinePointerDown = (event: PointerEvent) => {
  if (!canInteract.value || props.readonly) return
  isSeeking.value = true
  ;(event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId)
  seekFromPointer(event)
}

const handleTimelinePointerMove = (event: PointerEvent) => {
  if (isSeeking.value) seekFromPointer(event)
}

const handleTimelinePointerUp = (event: PointerEvent) => {
  if (!isSeeking.value) return
  isSeeking.value = false
  ;(event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(event.pointerId)
}

const handleTimelineKeydown = (event: KeyboardEvent) => {
  if (!canInteract.value || props.readonly) return
  const step = Math.max(1, duration.value * 0.05)
  if (event.key === "ArrowLeft") {
    event.preventDefault()
    seek(currentTime.value - 5)
  } else if (event.key === "ArrowRight") {
    event.preventDefault()
    seek(currentTime.value + 5)
  } else if (event.key === "PageUp") {
    event.preventDefault()
    seek(currentTime.value + step)
  } else if (event.key === "PageDown") {
    event.preventDefault()
    seek(currentTime.value - step)
  } else if (event.key === "Home") {
    event.preventDefault()
    seek(0)
  } else if (event.key === "End") {
    event.preventDefault()
    seek(duration.value)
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
  } else if (event.key === "f" || event.key === "F") {
    event.preventDefault()
    void toggleFullscreen()
  } else if (event.key === "ArrowLeft" && target !== timelineRef.value) {
    event.preventDefault()
    seek(currentTime.value - 5)
  } else if (event.key === "ArrowRight" && target !== timelineRef.value) {
    event.preventDefault()
    seek(currentTime.value + 5)
  }
}

const handleVolumeInput = (event: Event) => {
  const next = Number((event.target as HTMLInputElement).value)
  volume.value = next
  isMuted.value = next === 0
  if (videoRef.value) {
    videoRef.value.volume = next
    videoRef.value.muted = isMuted.value
  }
}

const handleSelectSubtitle = (srclang: string | null) => {
  applySubtitleTrack(srclang)
  subtitlesOpen.value = false
}

const handleSelectChapter = (chapter: VideoChapter) => {
  seek(chapter.startTime)
}

const handleFullscreenChange = () => {
  isFullscreen.value = document.fullscreenElement === rootRef.value
}

watch(resolvedUrl, () => {
  errorState.value = null
  autoplayNotice.value = false
  duration.value = 0
  currentTime.value = 0
  paused.value = true
})

watch(activeChapter, (next, prev) => {
  if (next?.id !== prev?.id) emit("chapterChange", next)
})

watch(
  () => props.muted,
  (muted) => {
    isMuted.value = muted
    if (videoRef.value) videoRef.value.muted = muted
  }
)

defineExpose({
  play,
  pause,
  togglePlay,
  seek,
  setPlaybackRate: syncPlaybackRate,
  toggleMute,
  toggleFullscreen,
  togglePip,
  retry
})

onMounted(() => {
  pipSupported.value = Boolean(
    typeof document !== "undefined" &&
    "pictureInPictureEnabled" in document &&
    document.pictureInPictureEnabled
  )
  fullscreenSupported.value = Boolean(
    typeof document !== "undefined" &&
    document.fullscreenEnabled &&
    typeof rootRef.value?.requestFullscreen === "function"
  )
  document.addEventListener("fullscreenchange", handleFullscreenChange)
})

onBeforeUnmount(() => {
  unbindTrack()
  if (typeof document !== "undefined") {
    document.removeEventListener("fullscreenchange", handleFullscreenChange)
  }
  videoRef.value?.pause()
})
</script>

<template>
  <div
    ref="rootRef"
    role="region"
    tabindex="0"
    :aria-label="props.title ?? labels.player"
    :data-disabled="props.disabled || undefined"
    :data-readonly="props.readonly || undefined"
    :class="
      cn(
        'flex w-full min-w-0 flex-col overflow-hidden rounded-(--ui-card-radius) border border-border-200 bg-surface text-fg outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
        props.disabled && 'opacity-60',
        props.ui?.root
      )
    "
    @keydown="handleRootKeydown"
  >
    <div
      :style="{ aspectRatio: props.aspectRatio }"
      :class="cn('relative w-full overflow-hidden bg-surface-100', props.ui?.viewport)"
    >
      <div
        v-if="props.loading"
        class="absolute inset-0 flex items-center justify-center bg-surface-100 text-fg-500"
        aria-busy="true"
      >
        <tact-icon
          class="animate-spin text-primary"
          :icon="Loader2"
          :size="24"
        />
      </div>

      <div
        v-else-if="!resolvedUrl"
        class="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-fg-500"
      >
        <tact-icon
          :icon="Video"
          :size="24"
        />
        <span class="text-sm">{{ labels.empty }}</span>
      </div>

      <div
        v-else-if="errorState"
        role="alert"
        class="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <tact-icon
          class="text-danger-ink"
          :icon="AlertCircle"
          :size="24"
        />
        <p class="max-w-sm text-sm text-fg-700">
          {{ errorState.message }}
        </p>
        <tact-button
          v-if="errorState.recoverable"
          size="xs"
          variant="outline"
          :prepend-icon="RotateCcw"
          @click="retry"
        >
          {{ labels.retry }}
        </tact-button>
      </div>

      <video
        v-else
        ref="videoRef"
        class="absolute inset-0 block h-full w-full object-contain"
        :key="reloadKey"
        :src="resolvedUrl"
        :poster="props.poster"
        :loop="props.loop"
        :muted="isMuted"
        :playsinline="props.playsinline"
        :preload="props.preload"
        :crossorigin="props.crossOrigin"
        @loadedmetadata="handleLoadedMetadata"
        @durationchange="handleDurationChange"
        @timeupdate="handleTimeUpdate"
        @play="handlePlay"
        @pause="handlePause"
        @ended="handleEnded"
        @error="handleVideoError"
        @click="togglePlay"
      >
        <track
          v-for="track in props.subtitles"
          :key="`${track.srclang}-${track.src}`"
          :src="track.src"
          :label="track.label"
          :srclang="track.srclang"
          :kind="track.kind ?? 'subtitles'"
          :default="track.default"
        />
      </video>

      <div
        v-if="activeCueText && !errorState && !props.loading"
        aria-live="polite"
        class="pointer-events-none absolute inset-x-4 bottom-3 flex justify-center"
      >
        <span
          class="max-w-full whitespace-pre-line rounded-(--ui-radius) bg-fg/85 px-2.5 py-1 text-center text-xs leading-snug text-surface shadow-sm"
        >
          {{ activeCueText }}
        </span>
      </div>

      <div
        v-if="autoplayNotice && !errorState"
        class="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2 rounded-(--ui-radius) border border-border-200 bg-surface/95 px-3 py-2 text-xs text-fg shadow-sm"
      >
        <span>{{ labels.autoplayBlocked }}</span>
        <tact-button
          size="xs"
          variant="solid"
          :prepend-icon="Play"
          @click="play"
        >
          {{ labels.play }}
        </tact-button>
      </div>
    </div>

    <div
      v-if="props.showControls"
      :class="
        cn(
          'flex flex-col gap-2 border-t border-border-200 bg-surface px-3 py-2.5',
          props.ui?.controls
        )
      "
    >
      <div
        ref="timelineRef"
        role="slider"
        tabindex="0"
        class="group relative flex h-4 cursor-pointer items-center outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        :aria-label="labels.seek"
        :aria-valuemin="0"
        :aria-valuemax="Math.round(duration)"
        :aria-valuenow="Math.round(currentTime)"
        :aria-valuetext="`${formattedCurrent} / ${formattedDuration}`"
        :aria-disabled="!canInteract || props.readonly"
        @pointerdown="handleTimelinePointerDown"
        @pointermove="handleTimelinePointerMove"
        @pointerup="handleTimelinePointerUp"
        @keydown="handleTimelineKeydown"
      >
        <div class="relative h-1.5 w-full overflow-hidden rounded-full bg-border-200">
          <div
            class="h-full rounded-full bg-primary transition-[width] duration-75 motion-reduce:transition-none"
            :style="{ width: progressPercent }"
          />
          <span
            v-for="marker in chapterMarkers"
            :key="marker.id"
            class="absolute top-0 bottom-0 w-0.5 bg-surface"
            :style="{ left: marker.left }"
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5">
          <tact-button
            size="xs"
            variant="ghost"
            icon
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

          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="props.disabled"
            :aria-label="isMuted ? labels.unmute : labels.mute"
            :title="isMuted ? labels.unmute : labels.mute"
            @click="toggleMute"
          >
            <tact-icon
              :icon="isMuted || volume === 0 ? VolumeX : Volume2"
              :size="15"
            />
          </tact-button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            class="hidden h-1.5 w-16 accent-primary sm:block"
            :value="isMuted ? 0 : volume"
            :disabled="props.disabled"
            :aria-label="labels.volume"
            @input="handleVolumeInput"
          />

          <span class="px-1 font-mono text-xs tabular-nums text-fg-500">
            {{ formattedCurrent }} / {{ formattedDuration }}
          </span>
        </div>

        <div class="flex items-center gap-1">
          <tact-button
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

          <tact-popover
            v-if="props.subtitles.length > 0"
            v-model:open="subtitlesOpen"
            side="top"
            align="end"
            width="w-40"
          >
            <template #trigger>
              <tact-button
                size="xs"
                :variant="activeSubtitle ? 'soft' : 'ghost'"
                icon
                :disabled="!canInteract"
                :aria-label="labels.captions"
                :title="labels.captions"
              >
                <tact-icon
                  :icon="Subtitles"
                  :size="15"
                />
              </tact-button>
            </template>

            <div class="flex flex-col gap-0.5 p-1">
              <tact-button
                size="xs"
                class="justify-start"
                :variant="activeSubtitle === null ? 'soft' : 'ghost'"
                @click="() => handleSelectSubtitle(null)"
              >
                {{ labels.captionsOff }}
              </tact-button>
              <tact-button
                v-for="track in props.subtitles"
                :key="track.srclang"
                size="xs"
                class="justify-start"
                :variant="activeSubtitle === track.srclang ? 'soft' : 'ghost'"
                @click="() => handleSelectSubtitle(track.srclang)"
              >
                {{ track.label }}
              </tact-button>
            </div>
          </tact-popover>

          <tact-button
            v-if="props.allowPip && pipSupported"
            size="xs"
            variant="ghost"
            icon
            :disabled="!canInteract"
            :aria-label="labels.pip"
            :title="labels.pip"
            @click="togglePip"
          >
            <tact-icon
              :icon="PictureInPicture2"
              :size="15"
            />
          </tact-button>

          <tact-button
            v-if="props.allowFullscreen && fullscreenSupported"
            size="xs"
            variant="ghost"
            icon
            :disabled="!canInteract"
            :aria-label="isFullscreen ? labels.exitFullscreen : labels.fullscreen"
            :title="isFullscreen ? labels.exitFullscreen : labels.fullscreen"
            @click="toggleFullscreen"
          >
            <tact-icon
              :icon="isFullscreen ? Minimize : Maximize"
              :size="15"
            />
          </tact-button>
        </div>
      </div>
    </div>

    <div
      v-if="props.chapters.length > 0"
      :class="
        cn(
          'flex flex-wrap items-center gap-1.5 border-t border-border-200 bg-surface-100/60 px-3 py-2',
          props.ui?.chapters
        )
      "
    >
      <tact-button
        v-for="chapter in props.chapters"
        :key="chapter.id"
        size="xs"
        :variant="activeChapter?.id === chapter.id ? 'soft' : 'ghost'"
        :disabled="!canInteract || props.readonly"
        @click="() => handleSelectChapter(chapter)"
      >
        {{ chapter.title }}
      </tact-button>
    </div>
  </div>
</template>
