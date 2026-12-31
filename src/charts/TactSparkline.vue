<script setup lang="ts">
import type { EChartsCoreOption } from "echarts/core"
import { graphic } from "echarts/core"
import { computed, ref } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import TactChartCanvas from "./TactChartCanvas.vue"
import type { ChartColorRole, ChartRenderer } from "./types"
import { buildChartTooltip, hexWithAlpha, resolveSeriesColor, useChartTheme } from "./useChartTheme"

const props = withDefaults(
  defineProps<{
    data: readonly number[]
    type?: "area" | "line" | "bar"
    color?: ChartColorRole | string
    height?: string
    smooth?: boolean | number
    showTooltip?: boolean
    loading?: boolean
    renderer?: ChartRenderer
    ariaLabel?: string
  }>(),
  {
    type: "area",
    color: "primary",
    height: "48px",
    smooth: undefined,
    showTooltip: true,
    loading: false,
    renderer: "svg",
    ariaLabel: undefined
  }
)

const { messages } = useAddonConfig("charts", translations)

const rootRef = ref<HTMLElement | null>(null)
const { palette } = useChartTheme(rootRef)

const option = computed<EChartsCoreOption>(() => {
  const p = palette.value
  const color = resolveSeriesColor(props.color, 0, p)

  return {
    animationDuration: p.animationDuration,
    grid: { top: 4, right: 2, bottom: 4, left: 2 },
    tooltip: props.showTooltip
      ? buildChartTooltip(p, {
          trigger: "axis",
          confine: true,
          padding: [4, 8],
          textStyle: { color: p.fg, fontFamily: p.fontFamily, fontSize: 11 },
          formatter: (params: unknown) => {
            const first = Array.isArray(params) ? params[0] : params
            const val = (first as { value?: number })?.value
            return val == null ? "" : String(val)
          }
        })
      : { show: false },
    xAxis: {
      type: "category",
      show: false,
      boundaryGap: props.type === "bar",
      data: props.data.map((_, idx) => idx)
    },
    yAxis: {
      type: "value",
      show: false,
      min: (value: { min: number }) => (props.type === "bar" ? 0 : value.min * 0.92)
    },
    series: [
      props.type === "bar"
        ? {
            type: "bar",
            data: [...props.data],
            barMaxWidth: 10,
            itemStyle: {
              color,
              borderRadius: [Math.min(3, p.barRadius), Math.min(3, p.barRadius), 0, 0]
            }
          }
        : {
            type: "line",
            data: [...props.data],
            smooth: props.smooth ?? (p.isSharp ? 0 : 0.4),
            showSymbol: false,
            lineStyle: { width: p.lineWidth, color },
            itemStyle: { color },
            areaStyle:
              props.type === "area"
                ? {
                    color: new graphic.LinearGradient(0, 0, 0, 1, [
                      { offset: 0, color: hexWithAlpha(color, p.areaOpacity) },
                      { offset: 1, color: hexWithAlpha(color, 0.02) }
                    ])
                  }
                : undefined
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
      skeleton-type="sparkline"
      :empty="!props.data.length"
      :aria-label="props.ariaLabel ?? messages.charts?.sparkline ?? 'Sparkline'"
    />
  </div>
</template>
