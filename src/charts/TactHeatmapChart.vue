<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { computed, ref } from "vue"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartColorRole, ChartRenderer, HeatmapEntry } from "./types"
import { hexWithAlpha, resolveSeriesColor, useChartTheme } from "./useChartTheme"

const props = withDefaults(
  defineProps<{
    data: readonly HeatmapEntry[]
    range?: string | readonly [string, string]
    color?: ChartColorRole | string
    height?: string
    loading?: boolean
    empty?: boolean
    emptyText?: string
    exportable?: boolean
    renderer?: ChartRenderer
    ariaLabel?: string
  }>(),
  {
    range: "2026",
    color: "success",
    height: "180px",
    loading: false,
    empty: false,
    emptyText: undefined,
    exportable: false,
    renderer: "svg",
    ariaLabel: "Activity heatmap"
  }
)

const rootRef = ref<HTMLElement | null>(null)
const { palette } = useChartTheme(rootRef)

const maxValue = computed(() => {
  let max = 1
  for (const [, val] of props.data) {
    if (val > max) max = val
  }
  return max
})

const option = computed<EChartsCoreOption>(() => {
  const p = palette.value
  const accent = resolveSeriesColor(props.color, 0, p)

  return {
    animationDuration: 360,
    tooltip: {
      position: "top",
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      padding: [6, 10],
      extraCssText: `border-radius: ${p.tooltipRadius}px;`,
      textStyle: { color: p.fg, fontFamily: p.fontFamily, fontSize: 12 },
      formatter: (params: unknown) => {
        const value = (params as { value?: HeatmapEntry })?.value
        if (!value) return ""
        return `${value[0]}: <strong>${value[1]}</strong>`
      }
    },
    visualMap: {
      min: 0,
      max: maxValue.value,
      show: false,
      inRange: {
        color: [
          hexWithAlpha(p.border, 0.35),
          hexWithAlpha(accent, 0.3),
          hexWithAlpha(accent, 0.55),
          hexWithAlpha(accent, 0.8),
          accent
        ]
      }
    },
    calendar: {
      top: 24,
      left: 32,
      right: 12,
      bottom: 8,
      cellSize: ["auto", 14],
      range: Array.isArray(props.range) ? [...props.range] : props.range,
      splitLine: { show: false },
      itemStyle: {
        color: hexWithAlpha(p.border, 0.25),
        borderColor: p.surface,
        borderWidth: 2,
        borderRadius: 3
      },
      yearLabel: { show: false },
      monthLabel: {
        color: p.muted,
        fontFamily: p.fontFamily,
        fontSize: 11
      },
      dayLabel: {
        firstDay: 1,
        color: p.muted,
        fontFamily: p.fontFamily,
        fontSize: 10
      }
    },
    series: [
      {
        type: "heatmap",
        coordinateSystem: "calendar",
        data: props.data.map(([day, val]) => [day, val])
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
      skeleton-type="heatmap"
      :empty="props.empty || !props.data.length"
      :empty-text="props.emptyText"
      :exportable="props.exportable"
      export-filename="heatmap-chart"
      :aria-label="props.ariaLabel"
    />
  </div>
</template>
