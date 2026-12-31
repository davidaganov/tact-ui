<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { graphic } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartExport, ChartRenderer, ChartSeries } from "./types"
import { buildChartTooltip, hexWithAlpha, resolveSeriesColor, useChartTheme } from "./useChartTheme"

const props = withDefaults(
  defineProps<{
    labels: readonly string[]
    series: readonly ChartSeries[]
    height?: string
    smooth?: boolean | number
    stacked?: boolean
    showLegend?: boolean
    showYAxis?: boolean
    loading?: boolean
    empty?: boolean
    emptyText?: string
    exportable?: boolean
    renderer?: ChartRenderer
    ariaLabel?: string
  }>(),
  {
    height: "240px",
    smooth: undefined,
    stacked: false,
    showLegend: false,
    showYAxis: false,
    loading: false,
    empty: false,
    emptyText: undefined,
    exportable: false,
    renderer: "svg",
    ariaLabel: undefined
  }
)

const emit = defineEmits<{ export: [payload: ChartExport] }>()

const { messages } = useAddonConfig("charts", translations)

const rootRef = ref<HTMLElement | null>(null)
const { palette } = useChartTheme(rootRef)

const option = computed<EChartsCoreOption>(() => {
  const p = palette.value
  return {
    animationDuration: p.animationDuration,
    animationEasing: "cubicOut",
    grid: {
      top: props.showLegend ? 32 : 12,
      right: 12,
      bottom: 24,
      left: props.showYAxis ? 42 : 12,
      containLabel: false
    },
    tooltip: buildChartTooltip(p, {
      trigger: "axis",
      axisPointer: {
        type: "line",
        lineStyle: {
          color: p.border,
          width: 1,
          type: p.gridLineType
        }
      }
    }),
    legend: props.showLegend
      ? {
          top: 0,
          right: 0,
          icon: p.legendIcon,
          itemWidth: p.isSharp ? 9 : 8,
          itemHeight: p.isSharp ? 9 : 8,
          itemGap: 14,
          textStyle: {
            color: p.muted,
            fontFamily: p.fontFamily,
            fontSize: 12
          }
        }
      : undefined,
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: [...props.labels],
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: p.muted,
        fontFamily: p.fontFamily,
        fontSize: 11,
        margin: 10
      }
    },
    yAxis: {
      type: "value",
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: props.showYAxis
        ? {
            color: p.muted,
            fontFamily: p.fontFamily,
            fontSize: 11
          }
        : { show: false },
      splitLine: {
        lineStyle: {
          color: hexWithAlpha(p.border, p.isSharp ? 0.85 : 0.65),
          width: 1,
          type: p.gridLineType
        }
      }
    },
    series: props.series.map((item, idx) => {
      const color = resolveSeriesColor(item.color, idx, p)
      return {
        name: item.label,
        type: "line",
        stack: props.stacked ? "total" : undefined,
        smooth: props.smooth ?? (p.isSharp ? 0 : 0.42),
        showSymbol: false,
        symbol: p.symbolShape,
        symbolSize: 6,
        data: [...item.data],
        itemStyle: { color },
        lineStyle: {
          width: p.lineWidth,
          color
        },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: hexWithAlpha(color, p.areaOpacity) },
            { offset: 1, color: hexWithAlpha(color, 0.02) }
          ])
        }
      }
    })
  }
})
</script>

<template>
  <div
    ref="rootRef"
    class="w-full min-w-0"
  >
    <tact-chart-canvas
      :option="option"
      :height="props.height"
      :renderer="props.renderer"
      :loading="props.loading"
      skeleton-type="area"
      :empty="props.empty || !props.series.length"
      :empty-text="props.emptyText"
      :exportable="props.exportable"
      export-filename="area-chart"
      :aria-label="props.ariaLabel ?? messages.charts?.area ?? 'Area chart'"
      @export="(payload: ChartExport) => emit('export', payload)"
    />
  </div>
</template>
