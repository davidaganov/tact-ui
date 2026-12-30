<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartExport, ChartRenderer, FunnelDatum } from "./types"
import { contrastOnColor, resolveSeriesColor, useChartTheme } from "./useChartTheme"

const props = withDefaults(
  defineProps<{
    data: readonly FunnelDatum[]
    sort?: "descending" | "ascending" | "none"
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
    sort: "descending",
    height: "240px",
    showLegend: false,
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
      textStyle: { color: p.fg, fontFamily: p.fontFamily, fontSize: 12 },
      formatter: "{b}: <strong>{c}</strong>"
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
    series: [
      {
        type: "funnel",
        left: "6%",
        right: "6%",
        top: 12,
        bottom: props.showLegend ? 36 : 12,
        minSize: "24%",
        maxSize: "100%",
        sort: props.sort,
        gap: 4,
        label: {
          show: true,
          position: "inside",
          fontFamily: p.fontFamily,
          fontSize: 12,
          fontWeight: 600
        },
        itemStyle: {
          borderWidth: 0,
          borderRadius: 4
        },
        data: props.data.map((item, idx) => {
          const fill = resolveSeriesColor(item.color, idx, p)
          return {
            name: item.name,
            value: item.value,
            itemStyle: { color: fill },
            label: { color: contrastOnColor(fill) }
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
      skeleton-type="funnel"
      :empty="props.empty || !props.data.length"
      :empty-text="props.emptyText"
      :exportable="props.exportable"
      export-filename="funnel-chart"
      :aria-label="props.ariaLabel ?? messages.charts?.funnel ?? 'Funnel chart'"
      @export="(payload: ChartExport) => emit('export', payload)"
    />
  </div>
</template>
