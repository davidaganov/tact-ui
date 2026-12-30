<script setup lang="ts">
import type Cropper from "cropperjs"
import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRef, watch } from "vue"
import {
  AlertCircle,
  Check,
  FlipHorizontal2,
  FlipVertical2,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  RotateCw,
  Undo2,
  ZoomIn,
  ZoomOut
} from "@lucide/vue"
import TactButton from "../../components/ui/TactButton.vue"
import TactIcon from "../../components/ui/TactIcon.vue"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import { useCropperLabels } from "./config"
import type {
  CropperAspectPreset,
  CropperErrorPayload,
  CropperMediaSource,
  CropperOutputFormat,
  CropperReadyPayload,
  CropperResult,
  CropperShape
} from "./types"
import {
  buildOutputFile,
  canvasToBlob,
  clampOutputDimensions,
  parseAspectRatio,
  readExifOrientation,
  useCropperObjectUrl
} from "./utils"

const props = withDefaults(
  defineProps<{
    src?: CropperMediaSource
    aspectRatio?: CropperAspectPreset | number
    aspectPresets?: CropperAspectPreset[]
    shape?: CropperShape
    clipCircle?: boolean
    outputWidth?: number
    outputHeight?: number
    maxOutputWidth?: number
    maxOutputHeight?: number
    outputFormat?: CropperOutputFormat
    outputQuality?: number
    outputName?: string
    zoomStep?: number
    minHeight?: number
    showAspectPresets?: boolean
    showRotateControls?: boolean
    showFlipControls?: boolean
    showZoomControls?: boolean
    showFooter?: boolean
    confirmLabel?: string
    cancelLabel?: string
    crossOrigin?: "anonymous" | "use-credentials"
    disabled?: boolean
    readonly?: boolean
    loading?: boolean
    ui?: UiParts<"ImageCropper">
  }>(),
  {
    src: null,
    aspectRatio: undefined,
    aspectPresets: () => ["free", "1:1", "16:9", "4:3"],
    shape: "rect",
    clipCircle: false,
    outputWidth: undefined,
    outputHeight: undefined,
    maxOutputWidth: 4096,
    maxOutputHeight: 4096,
    outputFormat: "image/png",
    outputQuality: 0.92,
    outputName: "cropped-image",
    zoomStep: 0.15,
    minHeight: 280,
    showAspectPresets: true,
    showRotateControls: true,
    showFlipControls: false,
    showZoomControls: true,
    showFooter: true,
    confirmLabel: undefined,
    cancelLabel: undefined,
    crossOrigin: "anonymous",
    disabled: false,
    readonly: false,
    loading: false,
    ui: undefined
  }
)

const emit = defineEmits<{
  ready: [payload: CropperReadyPayload]
  error: [payload: CropperErrorPayload]
  confirm: [result: CropperResult]
  cancel: []
}>()

const labels = useCropperLabels()
const { resolvedUrl } = useCropperObjectUrl(toRef(props, "src"))

const stageRef = ref<HTMLElement | null>(null)
const activeAspect = ref<CropperAspectPreset | number>(props.aspectRatio ?? "free")
const isReady = ref(false)
const isExporting = ref(false)
const errorState = ref<CropperErrorPayload | null>(null)
const isMounted = ref(false)

let cropperInstance: Cropper | null = null
let loadToken = 0

const canEdit = computed(
  () => isReady.value && !props.disabled && !props.readonly && !props.loading && !isExporting.value
)
const resolvedConfirmLabel = computed(() => props.confirmLabel ?? labels.value.confirm)
const resolvedCancelLabel = computed(() => props.cancelLabel ?? labels.value.cancel)

const destroyCropper = () => {
  if (cropperInstance) {
    try {
      cropperInstance.destroy()
    } catch {
      // Ignore cleanup errors if host already removed nodes.
    }
    cropperInstance = null
  }
  if (stageRef.value) stageRef.value.innerHTML = ""
  isReady.value = false
}

const applySelectionOptions = () => {
  const selection = cropperInstance?.getCropperSelection()
  if (!selection) return
  const ratio = parseAspectRatio(activeAspect.value)
  selection.aspectRatio = ratio
  selection.initialCoverage = 0.85
  selection.borderRadius = props.shape === "circle" || props.clipCircle ? "50%" : "0"
  const interactive = !props.disabled && !props.readonly
  selection.movable = interactive
  selection.resizable = interactive
  selection.zoomable = interactive
  selection.outlined = true
  const canvas = cropperInstance?.getCropperCanvas()
  if (canvas) canvas.disabled = !interactive
}

const mountCropper = async () => {
  const token = ++loadToken
  destroyCropper()
  errorState.value = null

  const url = resolvedUrl.value
  const stage = stageRef.value
  if (!isMounted.value || !url || !stage) return

  let orientation = 1
  if (props.src instanceof Blob) {
    try {
      const header = await props.src.slice(0, 65536).arrayBuffer()
      if (token !== loadToken) return
      orientation = readExifOrientation(header)
    } catch {
      orientation = 1
    }
  }

  let CropperCtor: typeof Cropper
  try {
    const mod = await import("cropperjs")
    CropperCtor = mod.default ?? mod.Cropper
  } catch {
    if (token !== loadToken) return
    const payload: CropperErrorPayload = {
      code: "engine-unavailable",
      message: labels.value.loadError,
      recoverable: false
    }
    errorState.value = payload
    emit("error", payload)
    return
  }

  if (token !== loadToken || !stageRef.value) return

  const img = document.createElement("img")
  img.alt = labels.value.canvas
  if (props.crossOrigin && !url.startsWith("blob:") && !url.startsWith("data:")) {
    img.crossOrigin = props.crossOrigin
  }
  img.src = url

  try {
    await new Promise<void>((resolve, reject) => {
      if (img.complete && img.naturalWidth > 0) {
        resolve()
        return
      }
      img.onload = () => resolve()
      img.onerror = () => reject(new Error("Image load error"))
    })
  } catch {
    if (token !== loadToken) return
    const payload: CropperErrorPayload = {
      code: "load-failed",
      message: labels.value.loadError,
      recoverable: true
    }
    errorState.value = payload
    emit("error", payload)
    return
  }

  if (token !== loadToken || !stageRef.value) return

  stageRef.value.innerHTML = ""
  stageRef.value.appendChild(img)

  try {
    const instance = new CropperCtor(img, { container: stageRef.value })
    cropperInstance = instance
    const canvas = instance.getCropperCanvas()
    if (canvas) {
      canvas.style.width = "100%"
      canvas.style.height = "100%"
      canvas.style.minHeight = `${props.minHeight}px`
      canvas.background = true
    }
    const cropperImage = instance.getCropperImage()
    if (cropperImage) {
      await cropperImage.$ready()
      if (token !== loadToken) {
        instance.destroy()
        return
      }
      cropperImage.$center("contain")
    }
    applySelectionOptions()
    isReady.value = true
    emit("ready", {
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight,
      orientation
    })
  } catch {
    if (token !== loadToken) return
    destroyCropper()
    const payload: CropperErrorPayload = {
      code: "load-failed",
      message: labels.value.loadError,
      recoverable: true
    }
    errorState.value = payload
    emit("error", payload)
  }
}

const setAspectRatio = (ratio: CropperAspectPreset | number) => {
  activeAspect.value = ratio
  const selection = cropperInstance?.getCropperSelection()
  if (!selection) return
  selection.aspectRatio = parseAspectRatio(ratio)
  selection.$reset()
  selection.$center()
}

const rotate = (degrees: number) => {
  if (!canEdit.value) return
  cropperInstance?.getCropperImage()?.$rotate(`${degrees}deg`)
}

const zoom = (delta: number) => {
  if (!canEdit.value) return
  cropperInstance?.getCropperImage()?.$zoom(delta)
}

const flipHorizontal = () => {
  if (!canEdit.value) return
  cropperInstance?.getCropperImage()?.$scale(-1, 1)
}

const flipVertical = () => {
  if (!canEdit.value) return
  cropperInstance?.getCropperImage()?.$scale(1, -1)
}

const reset = () => {
  if (!canEdit.value) return
  const image = cropperInstance?.getCropperImage()
  image?.$resetTransform()
  image?.$center("contain")
  const selection = cropperInstance?.getCropperSelection()
  selection?.$reset()
  selection?.$center()
}

const crop = async (): Promise<CropperResult | null> => {
  const selection = cropperInstance?.getCropperSelection()
  if (!selection || !canEdit.value) return null
  isExporting.value = true
  try {
    const rawW = props.outputWidth ?? Math.max(1, Math.round(selection.width || 512))
    const rawH = props.outputHeight ?? Math.max(1, Math.round(selection.height || 512))
    const target = clampOutputDimensions(rawW, rawH, props.maxOutputWidth, props.maxOutputHeight)
    const rawCanvas = await selection.$toCanvas({ width: target.width, height: target.height })

    let exportCanvas = rawCanvas
    if (props.clipCircle && props.outputFormat !== "image/jpeg") {
      const circleCanvas = document.createElement("canvas")
      circleCanvas.width = target.width
      circleCanvas.height = target.height
      const ctx = circleCanvas.getContext("2d")
      if (ctx) {
        ctx.beginPath()
        ctx.ellipse(
          target.width / 2,
          target.height / 2,
          target.width / 2,
          target.height / 2,
          0,
          0,
          Math.PI * 2
        )
        ctx.closePath()
        ctx.clip()
        ctx.drawImage(rawCanvas, 0, 0, target.width, target.height)
        exportCanvas = circleCanvas
      }
    }

    const blob = await canvasToBlob(exportCanvas, props.outputFormat, props.outputQuality)
    const file = buildOutputFile(blob, props.outputName, props.outputFormat)
    const result: CropperResult = {
      blob,
      file,
      width: exportCanvas.width,
      height: exportCanvas.height,
      mimeType: props.outputFormat
    }
    emit("confirm", result)
    return result
  } catch (err) {
    const isCors = err instanceof DOMException && err.name === "SecurityError"
    const payload: CropperErrorPayload = {
      code: isCors ? "cors" : "canvas-export",
      message: labels.value.exportError,
      recoverable: !isCors
    }
    errorState.value = payload
    emit("error", payload)
    return null
  } finally {
    isExporting.value = false
  }
}

const handleCancel = () => {
  emit("cancel")
}

const handleRetry = () => {
  void mountCropper()
}

const aspectLabel = (preset: CropperAspectPreset) =>
  preset === "free" ? labels.value.aspectFree : preset

watch(resolvedUrl, async () => {
  await nextTick()
  void mountCropper()
})

watch(
  () => props.aspectRatio,
  (next) => {
    setAspectRatio(next ?? "free")
  }
)

watch(
  () => [props.shape, props.clipCircle, props.disabled, props.readonly],
  () => {
    applySelectionOptions()
  }
)

defineExpose({
  crop,
  reset,
  rotate,
  zoom,
  flipHorizontal,
  flipVertical,
  setAspectRatio
})

onMounted(() => {
  isMounted.value = true
  if (resolvedUrl.value) void mountCropper()
})

onBeforeUnmount(() => {
  loadToken += 1
  destroyCropper()
})
</script>

<template>
  <div
    role="region"
    :aria-label="labels.title"
    :data-shape="props.shape"
    :data-disabled="props.disabled || undefined"
    :data-readonly="props.readonly || undefined"
    :class="
      cn(
        'flex w-full min-w-0 flex-col overflow-hidden rounded-(--ui-card-radius) border border-border-200 bg-surface text-fg',
        props.disabled && 'opacity-60',
        props.ui?.root
      )
    "
  >
    <div
      v-if="
        props.showAspectPresets ||
        props.showZoomControls ||
        props.showRotateControls ||
        props.showFlipControls
      "
      :class="
        cn(
          'flex flex-wrap items-center justify-between gap-2 border-b border-border-200 bg-surface px-3 py-2',
          props.ui?.toolbar
        )
      "
    >
      <div
        v-if="props.showAspectPresets && props.aspectPresets.length > 0"
        class="flex flex-wrap items-center gap-1"
      >
        <tact-button
          v-for="preset in props.aspectPresets"
          :key="preset"
          size="xs"
          :variant="activeAspect === preset ? 'soft' : 'ghost'"
          :disabled="!canEdit"
          @click="() => setAspectRatio(preset)"
        >
          {{ aspectLabel(preset) }}
        </tact-button>
      </div>

      <div class="flex flex-wrap items-center gap-1">
        <template v-if="props.showZoomControls">
          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="!canEdit"
            :aria-label="labels.zoomOut"
            :title="labels.zoomOut"
            @click="() => zoom(-props.zoomStep)"
          >
            <tact-icon
              :icon="ZoomOut"
              :size="15"
            />
          </tact-button>
          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="!canEdit"
            :aria-label="labels.zoomIn"
            :title="labels.zoomIn"
            @click="() => zoom(props.zoomStep)"
          >
            <tact-icon
              :icon="ZoomIn"
              :size="15"
            />
          </tact-button>
        </template>

        <template v-if="props.showRotateControls">
          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="!canEdit"
            :aria-label="labels.rotateLeft"
            :title="labels.rotateLeft"
            @click="() => rotate(-90)"
          >
            <tact-icon
              :icon="RotateCcw"
              :size="15"
            />
          </tact-button>
          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="!canEdit"
            :aria-label="labels.rotateRight"
            :title="labels.rotateRight"
            @click="() => rotate(90)"
          >
            <tact-icon
              :icon="RotateCw"
              :size="15"
            />
          </tact-button>
        </template>

        <template v-if="props.showFlipControls">
          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="!canEdit"
            :aria-label="labels.flipHorizontal"
            :title="labels.flipHorizontal"
            @click="flipHorizontal"
          >
            <tact-icon
              :icon="FlipHorizontal2"
              :size="15"
            />
          </tact-button>
          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="!canEdit"
            :aria-label="labels.flipVertical"
            :title="labels.flipVertical"
            @click="flipVertical"
          >
            <tact-icon
              :icon="FlipVertical2"
              :size="15"
            />
          </tact-button>
        </template>

        <tact-button
          size="xs"
          variant="ghost"
          icon
          :disabled="!canEdit"
          :aria-label="labels.reset"
          :title="labels.reset"
          @click="reset"
        >
          <tact-icon
            :icon="Undo2"
            :size="15"
          />
        </tact-button>
      </div>
    </div>

    <div
      :style="{ minHeight: `${props.minHeight}px` }"
      :class="
        cn('relative flex w-full items-center justify-center bg-surface-100', props.ui?.stage)
      "
    >
      <div
        v-if="props.loading"
        class="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-100 text-fg-500"
        :style="{ minHeight: `${props.minHeight}px` }"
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
        class="flex flex-col items-center gap-2 p-6 text-center text-fg-500"
      >
        <tact-icon
          :icon="ImageIcon"
          :size="24"
        />
        <span class="text-sm">{{ labels.empty }}</span>
      </div>

      <div
        v-else-if="errorState"
        role="alert"
        class="flex max-w-sm flex-col items-center gap-3 p-6 text-center"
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
          @click="handleRetry"
        >
          {{ labels.retry }}
        </tact-button>
      </div>

      <div
        v-show="resolvedUrl && !props.loading && !errorState"
        ref="stageRef"
        :class="cn('h-full w-full', props.disabled && 'pointer-events-none opacity-50 grayscale')"
        :style="{ minHeight: `${props.minHeight}px` }"
      />
    </div>

    <div
      v-if="props.showFooter"
      :class="
        cn(
          'flex items-center justify-end gap-2 border-t border-border-200 bg-surface px-3 py-2.5',
          props.ui?.footer
        )
      "
    >
      <slot name="footer">
        <tact-button
          size="sm"
          variant="ghost"
          :disabled="props.disabled || isExporting"
          @click="handleCancel"
        >
          {{ resolvedCancelLabel }}
        </tact-button>
        <tact-button
          size="sm"
          variant="solid"
          :prepend-icon="Check"
          :loading="isExporting"
          :disabled="!canEdit"
          @click="crop"
        >
          {{ resolvedConfirmLabel }}
        </tact-button>
      </slot>
    </div>
  </div>
</template>
