<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartColorRole, ChartExport, ChartRenderer } from "./types"
import { hexWithAlpha, resolveSeriesColor, useChartTheme } from "./useChartTheme"

const props = withDefaults(
  defineProps<{
    value: number
    min?: number
    max?: number
    unit?: string
    label?: string
    color?: ChartColorRole | string
    height?: string
    loading?: boolean
    exportable?: boolean
    renderer?: ChartRenderer
    ariaLabel?: string
  }>(),
  {
    min: 0,
    max: 100,
    unit: "%",
    label: undefined,
    color: "primary",
    height: "220px",
    loading: false,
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
  const accent = resolveSeriesColor(props.color, 0, p)

  return {
    animationDuration: p.animationDuration,
    series: [
      {
        type: "gauge",
        startAngle: 210,
        endAngle: -30,
        min: props.min,
        max: props.max,
        center: ["50%", "58%"],
        radius: "88%",
        progress: {
          show: true,
          roundCap: p.roundCap,
          width: 14,
          itemStyle: { color: accent }
        },
        pointer: { show: false },
        axisLine: {
          roundCap: p.roundCap,
          lineStyle: {
            width: 14,
            color: [[1, hexWithAlpha(p.border, 0.55)]]
          }
        },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: {
          show: Boolean(props.label),
          offsetCenter: [0, "26%"],
          color: p.muted,
          fontFamily: p.fontFamily,
          fontSize: 12,
          fontWeight: 500
        },
        detail: {
          valueAnimation: p.animationDuration > 0,
          offsetCenter: [0, "-4%"],
          fontSize: 28,
          fontWeight: p.headingWeight,
          fontFamily: p.displayFontFamily,
          color: p.fg,
          formatter: (val: number) => `${Math.round(val * 10) / 10}${props.unit}`
        },
        data: [{ value: props.value, name: props.label ?? "" }]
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
      skeleton-type="gauge"
      :exportable="props.exportable"
      export-filename="gauge-chart"
      :aria-label="props.ariaLabel ?? messages.charts?.gauge ?? 'Gauge chart'"
      @export="(payload: ChartExport) => emit('export', payload)"
    />
  </div>
</template>
