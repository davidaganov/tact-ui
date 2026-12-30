<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartExport, ChartRenderer, DonutDatum } from "./types"
import { resolveSeriesColor, useChartTheme } from "./useChartTheme"

const props = withDefaults(
  defineProps<{
    data: readonly DonutDatum[]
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
    height: "240px",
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
    animationEasing: "cubicOut",
    tooltip: {
      trigger: "item",
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      padding: [8, 12],
      extraCssText: `border-radius: ${p.tooltipRadius}px; box-shadow: 0 8px 24px -6px rgba(0,0,0,0.16);`,
      textStyle: { color: p.fg, fontFamily: p.fontFamily, fontSize: 12 }
    },
    legend: props.showLegend
      ? {
          bottom: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
          itemGap: 14,
          textStyle: { color: p.muted, fontFamily: p.fontFamily, fontSize: 12 }
        }
      : undefined,
    series: [
      {
        type: "pie",
        radius: ["58%", "82%"],
        center: ["50%", props.showLegend ? "44%" : "50%"],
        avoidLabelOverlap: true,
        padAngle: 3,
        itemStyle: {
          borderRadius: 6,
          borderWidth: 0
        },
        label: { show: false },
        emphasis: {
          scale: true,
          scaleSize: 4
        },
        data: props.data.map((item, idx) => ({
          name: item.name,
          value: item.value,
          itemStyle: {
            color: resolveSeriesColor(item.color, idx, p)
          }
        }))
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
      skeleton-type="donut"
      :empty="props.empty || !props.data.length"
      :empty-text="props.emptyText"
      :exportable="props.exportable"
      export-filename="donut-chart"
      :aria-label="props.ariaLabel ?? messages.charts?.donut ?? 'Donut chart'"
      @export="(payload: ChartExport) => emit('export', payload)"
    />
  </div>
</template>
