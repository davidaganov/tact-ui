<script setup lang="ts">
import * as echarts from "echarts/core"
import {
  BarChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  LineChart,
  PieChart,
  RadarChart
} from "echarts/charts"
import {
  CalendarComponent,
  GridComponent,
  LegendComponent,
  RadarComponent,
  TooltipComponent,
  VisualMapComponent
} from "echarts/components"
import type { EChartsCoreOption, EChartsType } from "echarts/core"
import { CanvasRenderer, SVGRenderer } from "echarts/renderers"
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue"
import { BarChart3, Download } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { formatMessage } from "../lib/formatMessage"
import ChartSkeleton from "./ChartSkeleton.vue"
import translations from "./messages.json"
import type { ChartExport, ChartRenderer, ChartSkeletonType } from "./types"

echarts.use([
  LineChart,
  BarChart,
  PieChart,
  HeatmapChart,
  GaugeChart,
  RadarChart,
  FunnelChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  CalendarComponent,
  VisualMapComponent,
  RadarComponent,
  SVGRenderer,
  CanvasRenderer
])

const props = withDefaults(
  defineProps<{
    option: EChartsCoreOption
    renderer?: ChartRenderer
    height?: string
    ariaLabel?: string
    loading?: boolean
    skeletonType?: ChartSkeletonType
    horizontal?: boolean
    empty?: boolean
    emptyText?: string
    exportable?: boolean
    exportFilename?: string
  }>(),
  {
    renderer: "svg",
    height: "240px",
    ariaLabel: undefined,
    loading: false,
    skeletonType: "bar",
    horizontal: false,
    empty: false,
    emptyText: undefined,
    exportable: false,
    exportFilename: "chart"
  }
)

const emit = defineEmits<{ export: [payload: ChartExport] }>()

const { messages } = useAddonConfig("charts", translations)
const text = computed(() => messages.value.charts)
const exportLabel = (format: string) =>
  formatMessage(text.value?.export ?? "Export {format}", { format })

const containerRef = ref<HTMLElement | null>(null)
const instance = shallowRef<EChartsType | null>(null)
let resizeObserver: ResizeObserver | null = null

const isStill = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ||
  (containerRef.value !== null &&
    parseFloat(getComputedStyle(containerRef.value).getPropertyValue("--ui-dur")) === 0)
const drawOption = (option: EChartsCoreOption) =>
  isStill() ? { ...option, animation: false } : option

const initChart = () => {
  if (!containerRef.value || typeof window === "undefined" || props.loading || props.empty) return
  instance.value?.dispose()
  const chart = echarts.init(containerRef.value, undefined, {
    renderer: props.renderer
  })
  chart.setOption(drawOption(props.option), true)
  instance.value = chart
}

const triggerDownload = (href: string, filename: string) => {
  const link = document.createElement("a")
  link.href = href
  link.download = filename
  link.click()
}

const exportImage = async (format: "png" | "svg") => {
  const chart = instance.value
  if (!chart || typeof document === "undefined") return

  if (format === "svg" && props.renderer === "svg") {
    const dataUrl = chart.getDataURL({ type: "svg" })
    emit("export", { format, dataUrl })
    triggerDownload(dataUrl, `${props.exportFilename}.svg`)
    return
  }

  if (props.renderer === "canvas") {
    const dataUrl = chart.getDataURL({ type: "png", pixelRatio: 2 })
    emit("export", { format: "png", dataUrl })
    triggerDownload(dataUrl, `${props.exportFilename}.png`)
    return
  }

  // Convert SVG chart data URL into a 2x PNG via offscreen canvas
  const svgUrl = chart.getDataURL({ type: "svg" })
  const rect = containerRef.value?.getBoundingClientRect()
  const width = Math.max(1, Math.round((rect?.width ?? 600) * 2))
  const height = Math.max(1, Math.round((rect?.height ?? 300) * 2))
  const img = new Image()
  await new Promise<void>((resolve) => {
    img.onload = () => resolve()
    img.onerror = () => resolve()
    img.src = svgUrl
  })
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.drawImage(img, 0, 0, width, height)
    const pngUrl = canvas.toDataURL("image/png")
    emit("export", { format: "png", dataUrl: pngUrl })
    triggerDownload(pngUrl, `${props.exportFilename}.png`)
  }
}

const handleExportPng = () => {
  void exportImage("png")
}

const handleExportSvg = () => {
  void exportImage("svg")
}

onMounted(async () => {
  // The colors of the theme are read in the hook of the parent, which comes next. A chart drawn
  // before that would be drawn twice, without its first animation.
  await nextTick()
  initChart()
  if (containerRef.value && typeof ResizeObserver !== "undefined") {
    resizeObserver = new ResizeObserver(() => {
      const chart = instance.value
      const box = containerRef.value
      if (!chart || !box) return
      // The first call comes at once, and every `resize` ends the animation that is running
      const isSame = chart.getWidth() === box.clientWidth && chart.getHeight() === box.clientHeight
      if (!isSame) chart.resize()
    })
    resizeObserver.observe(containerRef.value)
  }
})

watch(
  () => props.option,
  (next) => {
    if (!props.loading && !props.empty) {
      instance.value?.setOption(drawOption(next), { notMerge: true })
    }
  },
  { deep: true }
)

watch(
  () => [props.renderer, props.loading, props.empty] as const,
  async ([, loading, empty]) => {
    if (loading || empty) {
      instance.value?.dispose()
      instance.value = null
      return
    }
    await nextTick()
    initChart()
  }
)

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  resizeObserver = null
  instance.value?.dispose()
  instance.value = null
})

defineExpose({ chart: instance, container: containerRef, exportImage })
</script>

<template>
  <div class="group relative w-full min-w-0">
    <div
      v-if="props.exportable && !props.loading && !props.empty"
      class="mb-1.5 flex items-center justify-end gap-1"
    >
      <tact-button
        size="xs"
        color="neutral"
        variant="outline"
        :prepend-icon="Download"
        :aria-label="exportLabel('PNG')"
        :title="exportLabel('PNG')"
        @click="handleExportPng"
      >
        PNG
      </tact-button>
      <tact-button
        v-if="props.renderer === 'svg'"
        size="xs"
        color="neutral"
        variant="outline"
        :prepend-icon="Download"
        :aria-label="exportLabel('SVG')"
        :title="exportLabel('SVG')"
        @click="handleExportSvg"
      >
        SVG
      </tact-button>
    </div>

    <div
      v-if="props.loading"
      class="w-full min-w-0"
      :style="{ height: props.height }"
    >
      <chart-skeleton
        :type="props.skeletonType"
        :horizontal="props.horizontal"
      />
    </div>

    <div
      v-else-if="props.empty"
      role="status"
      class="border-border-200 bg-surface-50/60 text-fg-500 flex w-full flex-col items-center justify-center gap-2 rounded-(--ui-radius-md) border border-dashed p-4 text-center text-xs"
      :style="{ height: props.height }"
    >
      <bar-chart-3
        class="text-fg-400 size-5"
        aria-hidden="true"
      />
      <span>{{ props.emptyText ?? text?.empty ?? "No data to display" }}</span>
    </div>

    <div
      v-else
      role="img"
      :aria-label="props.ariaLabel ?? text?.label ?? 'Chart'"
      class="w-full min-w-0"
      :style="{ height: props.height }"
    >
      <div
        ref="containerRef"
        aria-hidden="true"
        class="h-full w-full min-w-0"
      />
    </div>
  </div>
</template>
