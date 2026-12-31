<script setup lang="ts">
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist"
import { onBeforeUnmount, onMounted, ref, watch } from "vue"
import type { PdfRotation } from "./types"

const props = defineProps<{
  pdfDoc: PDFDocumentProxy
  numPages: number
  currentPage: number
  rotation: PdfRotation
  label: string
}>()

const emit = defineEmits<{
  select: [page: number]
}>()

const rootRef = ref<HTMLElement | null>(null)
const renderedPages = new Set<number>()
const tasks = new Map<number, RenderTask>()
let observer: IntersectionObserver | null = null
let token = 0

const clearTasks = () => {
  for (const task of tasks.values()) {
    try {
      task.cancel()
    } catch {
      // Ignore cancel errors.
    }
  }
  tasks.clear()
  renderedPages.clear()
}

const renderThumb = async (pageNum: number, canvas: HTMLCanvasElement) => {
  if (renderedPages.has(pageNum)) return
  const currentToken = token
  renderedPages.add(pageNum)
  try {
    const page = await props.pdfDoc.getPage(pageNum)
    if (currentToken !== token) return
    const baseViewport = page.getViewport({ scale: 1, rotation: props.rotation })
    const scale = Math.min(112 / Math.max(1, baseViewport.width), 0.4)
    const viewport = page.getViewport({ scale, rotation: props.rotation })
    canvas.width = Math.max(1, Math.floor(viewport.width))
    canvas.height = Math.max(1, Math.floor(viewport.height))
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const task = page.render({ canvas, canvasContext: ctx, viewport, annotationMode: 0 })
    tasks.set(pageNum, task)
    await task.promise
    tasks.delete(pageNum)
  } catch {
    renderedPages.delete(pageNum)
    tasks.delete(pageNum)
  }
}

const observeCanvases = () => {
  observer?.disconnect()
  if (typeof IntersectionObserver === "undefined" || !rootRef.value) return
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const canvas = entry.target as HTMLCanvasElement
        const pageNum = Number(canvas.dataset.thumbPage)
        if (pageNum >= 1) void renderThumb(pageNum, canvas)
      }
    },
    { root: rootRef.value, rootMargin: "120px" }
  )
  const nodes = rootRef.value.querySelectorAll<HTMLCanvasElement>("canvas[data-thumb-page]")
  for (const node of nodes) observer.observe(node)
}

watch(
  () => [props.pdfDoc, props.numPages, props.rotation],
  () => {
    token += 1
    clearTasks()
    observeCanvases()
  }
)

onMounted(observeCanvases)

onBeforeUnmount(() => {
  token += 1
  observer?.disconnect()
  clearTasks()
})
</script>

<template>
  <nav
    ref="rootRef"
    :aria-label="props.label"
    class="flex h-full flex-col gap-2 overflow-y-auto p-2"
  >
    <button
      v-for="pageNum in props.numPages"
      :key="pageNum"
      type="button"
      :aria-current="pageNum === props.currentPage ? 'page' : undefined"
      class="flex flex-col items-center gap-1 rounded-(--ui-radius) border p-1.5 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary/50"
      :class="
        pageNum === props.currentPage
          ? 'border-primary bg-primary-50 text-fg'
          : 'border-border-200 bg-surface text-fg-500 hover:border-border-300'
      "
      @click="() => emit('select', pageNum)"
    >
      <canvas
        :data-thumb-page="pageNum"
        class="min-h-24 w-24 rounded-(--ui-radius-xs) bg-surface-100 object-contain"
      />
      <span class="font-mono tabular-nums">{{ pageNum }}</span>
    </button>
  </nav>
</template>
