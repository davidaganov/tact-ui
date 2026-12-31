<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartExport, ChartRenderer, DonutDatum } from "./types"
import { buildChartTooltip, resolveSeriesColor, useChartTheme } from "./useChartTheme"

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
    animationDuration: p.animationDuration,
    animationEasing: "cubicOut",
    tooltip: buildChartTooltip(p, {
      trigger: "item"
    }),
    legend: props.showLegend
      ? {
          bottom: 0,
          icon: p.legendIcon,
          itemWidth: p.isSharp ? 9 : 8,
          itemHeight: p.isSharp ? 9 : 8,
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
        padAngle: p.isSharp ? 1 : 3,
        itemStyle: {
          borderRadius: p.barRadius,
          borderColor: p.borderWidth >= 2 ? p.fg : undefined,
          borderWidth: p.borderWidth >= 2 ? 1.5 : 0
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
