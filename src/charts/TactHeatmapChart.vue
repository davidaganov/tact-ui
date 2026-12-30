<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartColorRole, ChartExport, ChartRenderer, HeatmapEntry } from "./types"
import { hexWithAlpha, resolveSeriesColor, useChartTheme } from "./useChartTheme"

const props = withDefaults(
  defineProps<{
    data: readonly HeatmapEntry[]
    /** A year, a month or two dates. By default the year of the newest entry. */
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
    range: undefined,
    color: "success",
    height: "180px",
    loading: false,
    empty: false,
    emptyText: undefined,
    exportable: false,
    renderer: "svg",
    ariaLabel: undefined
  }
)

const emit = defineEmits<{ export: [payload: ChartExport] }>()

const { locale, messages } = useAddonConfig("charts", translations)

// ECharts itself knows only the English and the Chinese names
const formatDates = (options: Intl.DateTimeFormatOptions, dates: number[]) => {
  const formatter = new Intl.DateTimeFormat(locale.value.code, { ...options, timeZone: "UTC" })
  return dates.map((date) => formatter.format(date))
}
const months = computed(() =>
  formatDates(
    { month: "short" },
    Array.from({ length: 12 }, (_, month) => Date.UTC(2026, month, 1))
  )
)
// The week starts with a Sunday, 4 January 2026
const weekdays = computed(() =>
  formatDates(
    { weekday: "narrow" },
    Array.from({ length: 7 }, (_, day) => Date.UTC(2026, 0, 4 + day))
  )
)

const rootRef = ref<HTMLElement | null>(null)
const { palette } = useChartTheme(rootRef)

const newestYear = computed(() => {
  const newest = props.data.reduce((latest, [day]) => (day > latest ? day : latest), "")
  return newest.slice(0, 4) || String(new Date().getFullYear())
})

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
      range: Array.isArray(props.range) ? [...props.range] : (props.range ?? newestYear.value),
      splitLine: { show: false },
      itemStyle: {
        color: hexWithAlpha(p.border, 0.25),
        borderColor: p.surface,
        borderWidth: 2,
        borderRadius: 3
      },
      yearLabel: { show: false },
      monthLabel: {
        nameMap: months.value,
        color: p.muted,
        fontFamily: p.fontFamily,
        fontSize: 11
      },
      dayLabel: {
        firstDay: 1,
        nameMap: weekdays.value,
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
      :aria-label="props.ariaLabel ?? messages.charts?.heatmap ?? 'Activity heatmap'"
      @export="(payload: ChartExport) => emit('export', payload)"
    />
  </div>
</template>
