<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import {
  AlertCircle,
  Camera,
  CameraOff,
  Flashlight,
  FlashlightOff,
  RefreshCw,
  RotateCcw,
  Upload
} from "@lucide/vue"
import TactButton from "../../components/ui/TactButton.vue"
import TactIcon from "../../components/ui/TactIcon.vue"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import { useQrScannerLabels } from "./config"
import type {
  QrCameraDevice,
  QrFrameDecoder,
  QrPermissionState,
  QrScanMode,
  QrScannerErrorCode,
  QrScannerErrorPayload,
  QrScanPayload
} from "./types"

interface NativeBarcodeDetector {
  detect(
    source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement
  ): Promise<{ rawValue?: string }[]>
}

interface NativeBarcodeDetectorCtor {
  new (options?: { formats?: string[] }): NativeBarcodeDetector
  getSupportedFormats?: () => Promise<string[]>
}

const props = withDefaults(
  defineProps<{
    mode?: QrScanMode
    dedupeMs?: number
    decoder?: QrFrameDecoder
    allowFileUpload?: boolean
    allowTorch?: boolean
    title?: string
    disabled?: boolean
    ui?: UiParts<"QrScanner">
  }>(),
  {
    mode: "single",
    dedupeMs: 1500,
    decoder: undefined,
    allowFileUpload: true,
    allowTorch: true,
    title: undefined,
    disabled: false,
    ui: undefined
  }
)

const active = defineModel<boolean>("active", { default: false })
const deviceId = defineModel<string | undefined>("deviceId", { default: undefined })

const emit = defineEmits<{
  scan: [payload: QrScanPayload]
  error: [payload: QrScannerErrorPayload]
  permissionChange: [state: QrPermissionState]
  devices: [devices: QrCameraDevice[]]
}>()

const labels = useQrScannerLabels()

const videoRef = ref<HTMLVideoElement | null>(null)
const fileInputRef = ref<HTMLInputElement | null>(null)
const permissionState = ref<QrPermissionState>("idle")
const devices = ref<QrCameraDevice[]>([])
const torchSupported = ref(false)
const torchOn = ref(false)
const errorState = ref<QrScannerErrorPayload | null>(null)
const isMounted = ref(false)

let activeStream: MediaStream | null = null
let nativeDetector: NativeBarcodeDetector | null = null
let detectorChecked = false
let rafId: number | null = null
let scanBusy = false
let sessionToken = 0
let lastValue = ""
let lastScanAt = 0
let scratchCanvas: HTMLCanvasElement | null = null

const isStreaming = computed(() => permissionState.value === "granted" && active.value)
const canSwitchCamera = computed(() => devices.value.length > 1 && isStreaming.value)

const setPermission = (next: QrPermissionState) => {
  if (permissionState.value !== next) {
    permissionState.value = next
    emit("permissionChange", next)
  }
}

const stopTracks = (stream: MediaStream | null) => {
  if (!stream) return
  for (const track of stream.getTracks()) {
    try {
      track.stop()
    } catch {
      // Ignore already-stopped track errors.
    }
  }
}

const stopScanLoop = () => {
  if (rafId !== null && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(rafId)
  }
  rafId = null
  scanBusy = false
}

const stopCamera = () => {
  sessionToken += 1
  stopScanLoop()
  stopTracks(activeStream)
  activeStream = null
  torchSupported.value = false
  torchOn.value = false
  if (videoRef.value) videoRef.value.srcObject = null
  if (active.value) active.value = false
  if (permissionState.value === "granted" || permissionState.value === "requesting") {
    setPermission("idle")
  }
}

const resolveNativeDetector = async (): Promise<NativeBarcodeDetector | null> => {
  if (detectorChecked) return nativeDetector
  detectorChecked = true
  if (typeof window === "undefined") return null
  const Ctor = (window as unknown as { BarcodeDetector?: NativeBarcodeDetectorCtor })
    .BarcodeDetector
  if (!Ctor) return null
  try {
    if (typeof Ctor.getSupportedFormats === "function") {
      const formats = await Ctor.getSupportedFormats()
      if (!formats.includes("qr_code")) return null
    }
    nativeDetector = new Ctor({ formats: ["qr_code"] })
    return nativeDetector
  } catch {
    return null
  }
}

const reportError = (code: QrScannerErrorCode, message: string, recoverable = true) => {
  const payload: QrScannerErrorPayload = { code, message, recoverable }
  errorState.value = payload
  emit("error", payload)
}

const handleDetectedValue = (value: string, source: "camera" | "file") => {
  const now = Date.now()
  if (source === "camera" && value === lastValue && now - lastScanAt < props.dedupeMs) {
    return
  }
  lastValue = value
  lastScanAt = now
  emit("scan", { value, format: "qr_code", source })
  if (source === "camera" && props.mode === "single") {
    stopCamera()
  }
}

const decodeVideoFrame = async (video: HTMLVideoElement): Promise<string | null> => {
  if (video.readyState < 2 || video.videoWidth <= 0 || video.videoHeight <= 0) return null
  const detector = await resolveNativeDetector()
  if (detector) {
    try {
      const results = await detector.detect(video)
      const hit = results.find((item) => Boolean(item.rawValue))
      if (hit?.rawValue) return hit.rawValue
    } catch {
      // Fall through to custom decoder if provided.
    }
  }
  if (!props.decoder || typeof document === "undefined") return null
  if (!scratchCanvas) scratchCanvas = document.createElement("canvas")
  scratchCanvas.width = video.videoWidth
  scratchCanvas.height = video.videoHeight
  const ctx = scratchCanvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight)
  const imageData = ctx.getImageData(0, 0, video.videoWidth, video.videoHeight)
  return await props.decoder({
    data: imageData.data,
    width: imageData.width,
    height: imageData.height
  })
}

const scheduleNextFrame = (token: number) => {
  if (token !== sessionToken || !active.value || typeof requestAnimationFrame !== "function") return
  rafId = requestAnimationFrame(async () => {
    if (token !== sessionToken || !active.value) return
    if (!scanBusy && videoRef.value) {
      scanBusy = true
      try {
        const value = await decodeVideoFrame(videoRef.value)
        if (token === sessionToken && value) {
          handleDetectedValue(value, "camera")
        }
      } finally {
        scanBusy = false
      }
    }
    scheduleNextFrame(token)
  })
}

const refreshDevices = async () => {
  if (typeof navigator === "undefined" || !navigator.mediaDevices?.enumerateDevices) return
  try {
    const list = await navigator.mediaDevices.enumerateDevices()
    const cameras = list
      .filter((d) => d.kind === "videoinput")
      .map((d, index) => ({
        deviceId: d.deviceId,
        label: d.label || `Camera ${index + 1}`
      }))
    devices.value = cameras
    emit("devices", cameras)
  } catch {
    // Ignore device enumeration errors.
  }
}

const startCamera = async () => {
  if (props.disabled || typeof navigator === "undefined") return
  errorState.value = null

  const detector = await resolveNativeDetector()
  if (!detector && !props.decoder) {
    setPermission("unsupported")
    reportError("unsupported", labels.value.unsupported, false)
    active.value = false
    return
  }

  if (typeof window !== "undefined" && !window.isSecureContext) {
    setPermission("unsupported")
    reportError("https-required", labels.value.httpsRequired, false)
    active.value = false
    return
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    setPermission("unsupported")
    reportError("unsupported", labels.value.unsupported, false)
    active.value = false
    return
  }

  const token = ++sessionToken
  stopScanLoop()
  stopTracks(activeStream)
  activeStream = null
  setPermission("requesting")
  if (!active.value) active.value = true

  const videoConstraints: Record<string, unknown> = deviceId.value
    ? { deviceId: { exact: deviceId.value } }
    : { facingMode: { ideal: "environment" } }

  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false })
  } catch (err) {
    if (token !== sessionToken) return
    active.value = false
    const name = err instanceof Error ? err.name : ""
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      setPermission("denied")
      reportError("permission-denied", labels.value.permissionDenied, true)
    } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      setPermission("no-camera")
      reportError("no-camera", labels.value.noCamera, true)
    } else {
      setPermission("idle")
      reportError("stream-error", labels.value.unsupported, true)
    }
    return
  }

  // Handle late getUserMedia resolution after unmount, stop, or hidden tab.
  if (token !== sessionToken || !isMounted.value || !active.value || document.hidden) {
    stopTracks(stream)
    return
  }

  activeStream = stream
  setPermission("granted")

  const track = stream.getVideoTracks()[0]
  if (track) {
    const caps = track.getCapabilities?.() as { torch?: boolean } | undefined
    torchSupported.value = Boolean(props.allowTorch && caps?.torch)
    const settings = track.getSettings?.()
    if (settings?.deviceId && !deviceId.value) deviceId.value = settings.deviceId
  }

  await refreshDevices()
  if (token !== sessionToken) {
    stopTracks(stream)
    return
  }

  if (videoRef.value) {
    videoRef.value.srcObject = stream
    try {
      await videoRef.value.play()
    } catch {
      // Ignore autoplay promise rejection when video is muted/playsinline.
    }
  }
  scheduleNextFrame(token)
}

const switchCamera = () => {
  if (!canSwitchCamera.value) return
  const idx = devices.value.findIndex((d) => d.deviceId === deviceId.value)
  const next = devices.value[(idx + 1) % devices.value.length]
  if (next) {
    deviceId.value = next.deviceId
    void startCamera()
  }
}

const toggleTorch = async () => {
  const track = activeStream?.getVideoTracks()[0]
  if (!track || !torchSupported.value) return
  const next = !torchOn.value
  try {
    await track.applyConstraints({
      advanced: [{ torch: next }]
    } as Record<string, unknown>)
    torchOn.value = next
  } catch {
    torchSupported.value = false
  }
}

const decodeFile = async (file: File): Promise<string | null> => {
  errorState.value = null
  const detector = await resolveNativeDetector()
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error("Image load failed"))
    })

    if (detector) {
      try {
        const results = await detector.detect(img)
        const hit = results.find((item) => Boolean(item.rawValue))
        if (hit?.rawValue) {
          handleDetectedValue(hit.rawValue, "file")
          return hit.rawValue
        }
      } catch {
        // Fall through to custom decoder.
      }
    }

    if (props.decoder) {
      const canvas = document.createElement("canvas")
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.drawImage(img, 0, 0)
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
        const decoded = await props.decoder({
          data: imageData.data,
          width: imageData.width,
          height: imageData.height
        })
        if (decoded) {
          handleDetectedValue(decoded, "file")
          return decoded
        }
      }
    }

    reportError("decode-failed", labels.value.decodeFailed, true)
    return null
  } catch {
    reportError("decode-failed", labels.value.decodeFailed, true)
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

const handleFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ""
  if (file) void decodeFile(file)
}

const handlePickFile = () => {
  fileInputRef.value?.click()
}

const handleToggleCamera = () => {
  if (active.value || permissionState.value === "requesting") stopCamera()
  else void startCamera()
}

const handleVisibilityChange = () => {
  if (typeof document !== "undefined" && document.hidden && activeStream) {
    stopCamera()
  }
}

watch(active, (isActive) => {
  if (!isMounted.value) return
  if (isActive && !activeStream && permissionState.value !== "requesting") {
    void startCamera()
  } else if (!isActive && (activeStream || permissionState.value === "requesting")) {
    stopCamera()
  }
})

defineExpose({
  start: startCamera,
  stop: stopCamera,
  switchCamera,
  toggleTorch,
  decodeFile
})

onMounted(() => {
  isMounted.value = true
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", handleVisibilityChange)
  }
  if (active.value) void startCamera()
})

onBeforeUnmount(() => {
  isMounted.value = false
  if (typeof document !== "undefined") {
    document.removeEventListener("visibilitychange", handleVisibilityChange)
  }
  stopCamera()
})
</script>

<template>
  <div
    role="region"
    data-ui-qr-scanner
    :aria-label="props.title ?? labels.scanner"
    :data-permission="permissionState"
    :data-disabled="props.disabled || undefined"
    :class="
      cn(
        'flex w-full min-w-0 flex-col overflow-hidden rounded-(--ui-card-radius) border border-border-200 bg-surface text-fg',
        props.disabled && 'opacity-60',
        props.ui?.root
      )
    "
  >
    <div
      :class="
        cn(
          'relative flex aspect-4/3 w-full items-center justify-center overflow-hidden bg-surface-100',
          props.ui?.viewport
        )
      "
    >
      <video
        v-show="isStreaming"
        ref="videoRef"
        muted
        playsinline
        class="h-full w-full object-cover"
      />

      <div
        v-if="isStreaming"
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div class="size-48 rounded-(--ui-card-radius) border-2 border-primary shadow-sm" />
      </div>

      <div
        v-else-if="errorState"
        role="alert"
        class="flex max-w-xs flex-col items-center gap-3 p-6 text-center"
      >
        <tact-icon
          class="text-danger-ink"
          :icon="AlertCircle"
          :size="24"
        />
        <p class="text-sm text-fg-700">
          {{ errorState.message }}
        </p>
        <tact-button
          v-if="errorState.recoverable"
          size="xs"
          variant="outline"
          :prepend-icon="RotateCcw"
          :disabled="props.disabled"
          @click="startCamera"
        >
          {{ labels.retry }}
        </tact-button>
      </div>

      <div
        v-else
        class="flex max-w-xs flex-col items-center gap-2 p-6 text-center text-fg-500"
      >
        <tact-icon
          :icon="Camera"
          :size="24"
        />
        <p class="text-sm">
          {{ permissionState === "requesting" ? labels.requesting : labels.idleHint }}
        </p>
      </div>
    </div>

    <div
      :class="
        cn(
          'flex flex-wrap items-center justify-between gap-2 border-t border-border-200 bg-surface px-3 py-2.5',
          props.ui?.controls
        )
      "
    >
      <div class="flex flex-wrap items-center gap-1.5">
        <tact-button
          size="xs"
          :variant="isStreaming ? 'soft' : 'solid'"
          :prepend-icon="isStreaming ? CameraOff : Camera"
          :disabled="props.disabled"
          @click="handleToggleCamera"
        >
          {{ isStreaming ? labels.stopCamera : labels.startCamera }}
        </tact-button>

        <tact-button
          v-if="canSwitchCamera"
          size="xs"
          variant="ghost"
          icon
          :disabled="props.disabled"
          :aria-label="labels.switchCamera"
          :title="labels.switchCamera"
          @click="switchCamera"
        >
          <tact-icon
            :icon="RefreshCw"
            :size="15"
          />
        </tact-button>

        <tact-button
          v-if="torchSupported && isStreaming"
          size="xs"
          :variant="torchOn ? 'soft' : 'ghost'"
          icon
          :disabled="props.disabled"
          :aria-label="torchOn ? labels.torchOff : labels.torchOn"
          :title="torchOn ? labels.torchOff : labels.torchOn"
          @click="toggleTorch"
        >
          <tact-icon
            :icon="torchOn ? FlashlightOff : Flashlight"
            :size="15"
          />
        </tact-button>
      </div>

      <div
        v-if="props.allowFileUpload"
        class="flex items-center"
      >
        <input
          ref="fileInputRef"
          type="file"
          accept="image/*"
          class="sr-only"
          :aria-label="labels.uploadFile"
          :disabled="props.disabled"
          @change="handleFileChange"
        />
        <tact-button
          size="xs"
          variant="outline"
          :prepend-icon="Upload"
          :disabled="props.disabled"
          @click="handlePickFile"
        >
          {{ labels.uploadFile }}
        </tact-button>
      </div>
    </div>
  </div>
</template>
