<script setup lang="ts">
import type { PDFDocumentProxy, RenderTask, TextLayer } from "pdfjs-dist"
import { onBeforeUnmount, onMounted, ref, watch } from "vue"
import type { PdfRotation } from "./types"
import { clampCanvasScale } from "./utils"

const props = defineProps<{
  pdfDoc: PDFDocumentProxy
  textLayerCtor: typeof TextLayer | null
  pageNumber: number
  scale: number
  rotation: PdfRotation
  maxCanvasPixels: number
  searchQuery?: string
}>()

const emit = defineEmits<{
  rendered: [payload: { page: number; width: number; height: number }]
  renderError: [error: unknown]
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const textLayerRef = ref<HTMLDivElement | null>(null)
const pageWidth = ref(0)
const pageHeight = ref(0)

let activeRenderTask: RenderTask | null = null
let activeTextLayer: TextLayer | null = null
let renderToken = 0

const cancelActive = () => {
  if (activeRenderTask) {
    try {
      activeRenderTask.cancel()
    } catch {
      // Ignore cancel errors if task already finished.
    }
    activeRenderTask = null
  }
  if (activeTextLayer) {
    try {
      activeTextLayer.cancel()
    } catch {
      // Ignore cancel errors.
    }
    activeTextLayer = null
  }
}

const highlightMatches = () => {
  const container = textLayerRef.value
  if (!container) return
  const needle = (props.searchQuery ?? "").trim().toLocaleLowerCase()
  const spans = container.querySelectorAll("span")
  for (const span of spans) {
    const text = (span.textContent ?? "").toLocaleLowerCase()
    if (needle && text.includes(needle)) {
      span.dataset.pdfMatch = "true"
    } else {
      delete span.dataset.pdfMatch
    }
  }
}

const renderPage = async () => {
  const token = ++renderToken
  cancelActive()

  const canvas = canvasRef.value
  if (!canvas) return

  try {
    const page = await props.pdfDoc.getPage(props.pageNumber)
    if (token !== renderToken) return

    const viewport = page.getViewport({ scale: props.scale, rotation: props.rotation })
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1
    const outputScale = clampCanvasScale(
      viewport.width,
      viewport.height,
      dpr,
      props.maxCanvasPixels
    )

    pageWidth.value = Math.round(viewport.width)
    pageHeight.value = Math.round(viewport.height)

    canvas.width = Math.max(1, Math.floor(viewport.width * outputScale))
    canvas.height = Math.max(1, Math.floor(viewport.height * outputScale))
    canvas.style.width = `${viewport.width}px`
    canvas.style.height = `${viewport.height}px`

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const transform = outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined
    const task = page.render({
      canvas,
      canvasContext: ctx,
      viewport,
      transform,
      annotationMode: 0
    })
    activeRenderTask = task
    await task.promise
    if (token !== renderToken) return
    activeRenderTask = null

    const layerEl = textLayerRef.value
    if (layerEl && props.textLayerCtor) {
      layerEl.innerHTML = ""
      layerEl.style.setProperty("--scale-factor", String(viewport.scale))
      const textContent = await page.getTextContent()
      if (token !== renderToken) return
      const textLayer = new props.textLayerCtor({
        textContentSource: textContent,
        container: layerEl,
        viewport
      })
      activeTextLayer = textLayer
      await textLayer.render()
      if (token !== renderToken) return
      activeTextLayer = null
      highlightMatches()
    }

    emit("rendered", {
      page: props.pageNumber,
      width: pageWidth.value,
      height: pageHeight.value
    })
  } catch (err) {
    if (token !== renderToken) return
    const name = err instanceof Error ? err.name : ""
    if (name === "RenderingCancelledException") return
    emit("renderError", err)
  }
}

watch(
  () => [props.pdfDoc, props.pageNumber, props.scale, props.rotation, props.maxCanvasPixels],
  () => {
    void renderPage()
  }
)

watch(
  () => props.searchQuery,
  () => {
    highlightMatches()
  }
)

onMounted(() => {
  void renderPage()
})

onBeforeUnmount(() => {
  renderToken += 1
  cancelActive()
})
</script>

<template>
  <div
    class="relative mx-auto overflow-hidden rounded-(--ui-radius-sm) border border-border-200 bg-surface shadow-1"
    :data-pdf-page="props.pageNumber"
    :style="
      pageWidth > 0 && pageHeight > 0
        ? { width: `${pageWidth}px`, height: `${pageHeight}px` }
        : undefined
    "
  >
    <canvas
      ref="canvasRef"
      class="block"
    />
    <div
      ref="textLayerRef"
      class="tact-pdf-text-layer absolute inset-0 overflow-hidden leading-none"
    />
  </div>
</template>

<style scoped>
.tact-pdf-text-layer {
  user-select: text;
  -webkit-user-select: text;
}

.tact-pdf-text-layer :deep(span),
.tact-pdf-text-layer :deep(br) {
  position: absolute;
  color: transparent;
  white-space: pre;
  cursor: text;
  transform-origin: 0% 0%;
}

.tact-pdf-text-layer :deep(span[data-pdf-match="true"]) {
  background-color: color-mix(in oklch, var(--ui-warning) 35%, transparent);
  border-radius: 2px;
}

.tact-pdf-text-layer :deep(::selection) {
  background-color: color-mix(in oklch, var(--ui-primary) 28%, transparent);
}
</style>
