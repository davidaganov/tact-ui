<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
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
    stacked?: boolean
    horizontal?: boolean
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
    stacked: false,
    horizontal: false,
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
  const categoryAxis = {
    type: "category",
    data: [...props.labels],
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      color: p.muted,
      fontFamily: p.fontFamily,
      fontSize: 11,
      margin: 10
    }
  }
  const valueAxis = {
    type: "value",
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: props.showYAxis
      ? { color: p.muted, fontFamily: p.fontFamily, fontSize: 11 }
      : { show: false },
    splitLine: {
      lineStyle: {
        color: hexWithAlpha(p.border, 0.7),
        width: 1
      }
    }
  }

  return {
    animationDuration: 400,
    animationEasing: "cubicOut",
    grid: {
      top: props.showLegend ? 32 : 12,
      right: 12,
      bottom: 24,
      left: props.horizontal ? 72 : props.showYAxis ? 42 : 12
    },
    tooltip: {
      trigger: "axis",
      axisPointer: { type: "shadow" },
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      padding: [8, 12],
      extraCssText: `border-radius: ${p.tooltipRadius}px; box-shadow: 0 8px 24px -6px rgba(0,0,0,0.16);`,
      textStyle: { color: p.fg, fontFamily: p.fontFamily, fontSize: 12 }
    },
    legend: props.showLegend
      ? {
          top: 0,
          right: 0,
          icon: "roundRect",
          itemWidth: 10,
          itemHeight: 10,
          itemGap: 14,
          textStyle: { color: p.muted, fontFamily: p.fontFamily, fontSize: 12 }
        }
      : undefined,
    xAxis: props.horizontal ? valueAxis : categoryAxis,
    yAxis: props.horizontal ? categoryAxis : valueAxis,
    series: props.series.map((item, idx) => {
      const color = resolveSeriesColor(item.color, idx, p)
      const capRadius = props.horizontal ? [0, 6, 6, 0] : [6, 6, 0, 0]

      if (!props.stacked) {
        return {
          name: item.label,
          type: "bar",
          barMaxWidth: 32,
          data: [...item.data],
          itemStyle: {
            color,
            borderRadius: capRadius
          }
        }
      }

      return {
        name: item.label,
        type: "bar",
        stack: "total",
        barMaxWidth: 32,
        itemStyle: { color },
        data: item.data.map((val, catIdx) => {
          const hasAbove = props.series
            .slice(idx + 1)
            .some((upper) => (upper.data[catIdx] ?? 0) > 0)
          return {
            value: val,
            itemStyle: {
              color,
              borderRadius: !hasAbove && val > 0 ? capRadius : [0, 0, 0, 0]
            }
          }
        })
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
      skeleton-type="bar"
      :horizontal="props.horizontal"
      :empty="props.empty || !props.series.length"
      :empty-text="props.emptyText"
      :exportable="props.exportable"
      export-filename="bar-chart"
      :aria-label="props.ariaLabel ?? messages.charts?.bar ?? 'Bar chart'"
      @export="(payload: ChartExport) => emit('export', payload)"
    />
  </div>
</template>
