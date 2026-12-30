<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartExport, ChartRenderer, RadarIndicator, RadarSeries } from "./types"
import { hexWithAlpha, resolveSeriesColor, useChartTheme } from "./useChartTheme"

const props = withDefaults(
  defineProps<{
    indicators: readonly RadarIndicator[]
    series: readonly RadarSeries[]
    height?: string
    showLegend?: boolean
    loading?: boolean
    empty?: boolean
    emptyText?: string
    exportable?: boolean
    renderer?: ChartRenderer
    ariaLabel?: string
  }>(),
  {
    height: "250px",
    showLegend: true,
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
    tooltip: {
      trigger: "item",
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      padding: [8, 12],
      extraCssText: `border-radius: ${p.tooltipRadius}px;`,
      textStyle: { color: p.fg, fontFamily: p.fontFamily, fontSize: 12 }
    },
    legend: props.showLegend
      ? {
          bottom: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: p.muted, fontFamily: p.fontFamily, fontSize: 12 }
        }
      : undefined,
    radar: {
      center: ["50%", props.showLegend ? "45%" : "50%"],
      radius: "66%",
      indicator: props.indicators.map((item) => ({ name: item.name, max: item.max })),
      axisName: {
        color: p.muted,
        fontFamily: p.fontFamily,
        fontSize: 11
      },
      splitLine: {
        lineStyle: { color: hexWithAlpha(p.border, 0.75) }
      },
      splitArea: {
        areaStyle: { color: [hexWithAlpha(p.border, 0.08), "transparent"] }
      },
      axisLine: {
        lineStyle: { color: hexWithAlpha(p.border, 0.75) }
      }
    },
    series: [
      {
        type: "radar",
        data: props.series.map((item, idx) => {
          const color = resolveSeriesColor(item.color, idx, p)
          return {
            name: item.name,
            value: [...item.values],
            symbol: "circle",
            symbolSize: 5,
            lineStyle: { width: 2, color },
            itemStyle: { color },
            areaStyle: { color: hexWithAlpha(color, 0.22) }
          }
        })
      }
    ]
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
      skeleton-type="radar"
      :empty="props.empty || !props.series.length || !props.indicators.length"
      :empty-text="props.emptyText"
      :exportable="props.exportable"
      export-filename="radar-chart"
      :aria-label="props.ariaLabel ?? messages.charts?.radar ?? 'Radar chart'"
      @export="(payload: ChartExport) => emit('export', payload)"
    />
  </div>
</template>
