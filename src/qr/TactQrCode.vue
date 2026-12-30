<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue"
import { AlertCircle, Download, Loader2, QrCode } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactIcon from "../components/ui/TactIcon.vue"
import { cn } from "../lib/cn"
import type { UiParts } from "../types"
import { useQrLabels } from "./config"
import { buildQrMatrix, buildQrSvgPath, computeIntegerPngScale, renderQrSvgString } from "./matrix"
import type {
  QrErrorCorrectionLevel,
  QrErrorPayload,
  QrMatrix,
  QrReadyPayload,
  QrRenderMode
} from "./types"

const props = withDefaults(
  defineProps<{
    value?: string
    level?: QrErrorCorrectionLevel
    size?: number
    quietZone?: number
    logo?: string
    logoSizeRatio?: number
    renderAs?: QrRenderMode
    title?: string
    showDownload?: boolean
    fileName?: string
    disabled?: boolean
    loading?: boolean
    ui?: UiParts<"QrCode">
  }>(),
  {
    value: "",
    level: "M",
    size: 200,
    quietZone: 4,
    logo: undefined,
    logoSizeRatio: 0.2,
    renderAs: "svg",
    title: undefined,
    showDownload: false,
    fileName: "qr-code",
    disabled: false,
    loading: false,
    ui: undefined
  }
)

const emit = defineEmits<{
  ready: [payload: QrReadyPayload]
  error: [payload: QrErrorPayload]
}>()

const labels = useQrLabels()
const frameRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const errorState = ref<QrErrorPayload | null>(null)

const resolvedSize = computed(() => Math.max(64, Math.round(props.size)))

const matrix = computed<QrMatrix | null>(() => {
  if (!props.value) return null
  try {
    return buildQrMatrix(props.value, {
      level: props.level,
      quietZone: props.quietZone,
      hasLogo: Boolean(props.logo)
    })
  } catch {
    return null
  }
})

const svgPath = computed(() => (matrix.value ? buildQrSvgPath(matrix.value) : ""))

const logoBox = computed(() => {
  if (!props.logo || !matrix.value) return null
  const ratio = Math.max(0.1, Math.min(0.26, props.logoSizeRatio))
  const logoUnits = Math.round(matrix.value.size * ratio * 100) / 100
  const padUnits = Math.max(0.6, logoUnits * 0.14)
  const boxUnits = logoUnits + padUnits * 2
  return {
    boxX: (matrix.value.size - boxUnits) / 2,
    boxSize: boxUnits,
    imgX: (matrix.value.size - logoUnits) / 2,
    imgSize: logoUnits
  }
})

const resolveColors = () => {
  if (typeof window === "undefined" || !frameRef.value) {
    return { foreground: "#111827", background: "#ffffff" }
  }
  const style = getComputedStyle(frameRef.value)
  return {
    foreground: style.color || "#111827",
    background: style.backgroundColor || "#ffffff"
  }
}

const drawToCanvas = async (canvas: HTMLCanvasElement, currentMatrix: QrMatrix) => {
  const scale = computeIntegerPngScale(resolvedSize.value, currentMatrix.size)
  const px = currentMatrix.size * scale
  canvas.width = px
  canvas.height = px
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  const { foreground, background } = resolveColors()
  ctx.fillStyle = background
  ctx.fillRect(0, 0, px, px)
  ctx.fillStyle = foreground

  for (let y = 0; y < currentMatrix.size; y++) {
    const row = currentMatrix.data[y]
    if (!row) continue
    for (let x = 0; x < currentMatrix.size; x++) {
      if (row[x]) ctx.fillRect(x * scale, y * scale, scale, scale)
    }
  }

  if (props.logo && logoBox.value) {
    try {
      const img = new Image()
      img.crossOrigin = "anonymous"
      img.src = props.logo
      await new Promise<void>((resolve, reject) => {
        if (img.complete && img.naturalWidth > 0) {
          resolve()
          return
        }
        img.onload = () => resolve()
        img.onerror = () => reject(new Error("Logo load failed"))
      })
      const boxPx = logoBox.value.boxSize * scale
      const boxOffset = logoBox.value.boxX * scale
      const imgPx = logoBox.value.imgSize * scale
      const imgOffset = logoBox.value.imgX * scale
      ctx.fillStyle = background
      ctx.fillRect(boxOffset, boxOffset, boxPx, boxPx)
      ctx.drawImage(img, imgOffset, imgOffset, imgPx, imgPx)
    } catch {
      // Keep readable QR code even if optional logo fails to load.
    }
  }
}

const toSvgString = (): string => {
  if (!matrix.value) return ""
  const { foreground, background } = resolveColors()
  return renderQrSvgString(matrix.value, {
    size: resolvedSize.value,
    foreground,
    background,
    logo: props.logo,
    logoSizeRatio: props.logoSizeRatio
  })
}

const toPngBlob = async (): Promise<Blob | null> => {
  if (!matrix.value || typeof document === "undefined") return null
  const canvas = document.createElement("canvas")
  await drawToCanvas(canvas, matrix.value)
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png")
  })
}

const triggerDownload = (blob: Blob, ext: "svg" | "png") => {
  if (typeof document === "undefined") return
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `${props.fileName.replace(/\.(png|svg)$/i, "") || "qr-code"}.${ext}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const downloadSvg = () => {
  const svg = toSvgString()
  if (!svg) return
  triggerDownload(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }), "svg")
}

const downloadPng = async () => {
  const blob = await toPngBlob()
  if (blob) triggerDownload(blob, "png")
}

const syncCanvas = () => {
  if (props.renderAs === "canvas" && canvasRef.value && matrix.value) {
    void drawToCanvas(canvasRef.value, matrix.value)
  }
}

watch(
  () => [props.value, props.level, props.quietZone, props.logo],
  () => {
    if (!props.value) {
      errorState.value = null
      return
    }
    if (!matrix.value) {
      const code = props.value.length > 1000 ? "overflow" : "encode"
      const payload: QrErrorPayload = {
        code,
        message: code === "overflow" ? labels.value.overflowError : labels.value.encodeError
      }
      errorState.value = payload
      emit("error", payload)
      return
    }
    errorState.value = null
    emit("ready", {
      size: resolvedSize.value,
      moduleCount: matrix.value.size,
      effectiveLevel: matrix.value.effectiveLevel
    })
    syncCanvas()
  },
  { immediate: true }
)

watch(
  () => [props.renderAs, props.size, props.logoSizeRatio],
  () => {
    syncCanvas()
  }
)

defineExpose({
  toSvgString,
  toPngBlob,
  downloadSvg,
  downloadPng
})

onMounted(syncCanvas)
</script>

<template>
  <div
    data-ui-qr
    :data-disabled="props.disabled || undefined"
    :class="
      cn(
        'inline-flex flex-col items-center gap-2.5 text-fg',
        props.disabled && 'opacity-60',
        props.ui?.root
      )
    "
  >
    <div
      ref="frameRef"
      role="img"
      :aria-label="props.title ?? labels.label"
      :style="{ width: `${resolvedSize}px`, height: `${resolvedSize}px` }"
      :class="
        cn(
          'tact-qr-surface relative flex items-center justify-center overflow-hidden rounded-(--ui-card-radius) border border-border-200',
          props.ui?.frame
        )
      "
    >
      <div
        v-if="props.loading"
        class="flex h-full w-full items-center justify-center bg-surface-100"
        aria-busy="true"
      >
        <tact-icon
          class="animate-spin text-primary"
          :icon="Loader2"
          :size="22"
        />
      </div>

      <div
        v-else-if="errorState"
        role="alert"
        class="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface p-4 text-center text-danger-ink"
      >
        <tact-icon
          :icon="AlertCircle"
          :size="22"
        />
        <span class="text-xs">{{ errorState.message }}</span>
      </div>

      <div
        v-else-if="!matrix"
        class="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-100 p-4 text-center text-fg-500"
      >
        <tact-icon
          :icon="QrCode"
          :size="24"
        />
        <span class="text-xs">{{ labels.empty }}</span>
      </div>

      <canvas
        v-else-if="props.renderAs === 'canvas'"
        ref="canvasRef"
        class="block h-full w-full"
      />

      <svg
        v-else
        class="block h-full w-full"
        shape-rendering="crispEdges"
        :viewBox="`0 0 ${matrix.size} ${matrix.size}`"
      >
        <rect
          width="100%"
          height="100%"
          class="tact-qr-bg"
        />
        <path
          :d="svgPath"
          fill="currentColor"
        />
        <template v-if="props.logo && logoBox">
          <rect
            :x="logoBox.boxX"
            :y="logoBox.boxX"
            :width="logoBox.boxSize"
            :height="logoBox.boxSize"
            rx="1.2"
            class="tact-qr-bg"
          />
          <image
            :href="props.logo"
            :x="logoBox.imgX"
            :y="logoBox.imgX"
            :width="logoBox.imgSize"
            :height="logoBox.imgSize"
            preserveAspectRatio="xMidYMid slice"
          />
        </template>
      </svg>
    </div>

    <div
      v-if="props.showDownload && matrix && !props.loading && !errorState"
      :class="cn('flex items-center gap-1.5', props.ui?.actions)"
    >
      <tact-button
        size="xs"
        variant="outline"
        :prepend-icon="Download"
        :disabled="props.disabled"
        @click="downloadPng"
      >
        {{ labels.downloadPng }}
      </tact-button>
      <tact-button
        size="xs"
        variant="outline"
        :prepend-icon="Download"
        :disabled="props.disabled"
        @click="downloadSvg"
      >
        {{ labels.downloadSvg }}
      </tact-button>
    </div>
  </div>
</template>

<style scoped>
.tact-qr-surface {
  background-color: light-dark(var(--ui-surface), var(--ui-fg));
  color: light-dark(var(--ui-fg), var(--ui-surface));
}

.tact-qr-bg {
  fill: light-dark(var(--ui-surface), var(--ui-fg));
}
</style>
