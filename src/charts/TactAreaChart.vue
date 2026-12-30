<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { graphic } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartExport, ChartRenderer, ChartSeries } from "./types"
import { hexWithAlpha, resolveSeriesColor, useChartTheme } from "./useChartTheme"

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
    smooth: 0.42,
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
    animationDuration: 450,
    animationEasing: "cubicOut",
    grid: {
      top: props.showLegend ? 32 : 12,
      right: 12,
      bottom: 24,
      left: props.showYAxis ? 42 : 12,
      containLabel: false
    },
    tooltip: {
      trigger: "axis",
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      padding: [8, 12],
      extraCssText: `border-radius: ${p.tooltipRadius}px; box-shadow: 0 8px 24px -6px rgba(0,0,0,0.16);`,
      textStyle: {
        color: p.fg,
        fontFamily: p.fontFamily,
        fontSize: 12
      },
      axisPointer: {
        type: "line",
        lineStyle: {
          color: p.border,
          width: 1,
          type: "dashed"
        }
      }
    },
    legend: props.showLegend
      ? {
          top: 0,
          right: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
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
          color: hexWithAlpha(p.border, 0.7),
          width: 1
        }
      }
    },
    series: props.series.map((item, idx) => {
      const color = resolveSeriesColor(item.color, idx, p)
      return {
        name: item.label,
        type: "line",
        stack: props.stacked ? "total" : undefined,
        smooth: props.smooth,
        showSymbol: false,
        symbol: "circle",
        symbolSize: 6,
        data: [...item.data],
        itemStyle: { color },
        lineStyle: {
          width: 2,
          color
        },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: hexWithAlpha(color, 0.42) },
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
