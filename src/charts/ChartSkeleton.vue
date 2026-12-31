<script setup lang="ts">
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"
import type { ChartSkeletonType } from "./types"

const props = withDefaults(
  defineProps<{
    type?: ChartSkeletonType
    horizontal?: boolean
  }>(),
  {
    type: "bar",
    horizontal: false
  }
)

const { messages } = useAddonConfig("charts", translations)

const VERTICAL_BARS = [46, 78, 58, 92, 66, 84]
const HORIZONTAL_BARS = [82, 64, 92, 54, 74]
const FUNNEL_WIDTHS = ["92%", "70%", "48%", "28%"]
const HEATMAP_CELLS = Array.from({ length: 60 }, (_, idx) => (idx * 7 + (idx % 4) * 3) % 4)
</script>

<template>
  <div
    role="status"
    aria-busy="true"
    :aria-label="messages.charts?.loading ?? 'Loading chart'"
    class="ui-panel flex h-full w-full flex-col justify-between overflow-hidden rounded-(--ui-card-radius) p-3.5"
    :data-chart-skeleton="props.type"
  >
    <template v-if="props.type === 'area'">
      <div class="flex items-center justify-end gap-2">
        <span class="bg-border-200 h-2.5 w-14 animate-pulse rounded-full" />
        <span class="bg-border-200 h-2.5 w-14 animate-pulse rounded-full" />
      </div>
      <svg
        viewBox="0 0 320 110"
        preserveAspectRatio="none"
        class="my-2 w-full flex-1 animate-pulse"
        aria-hidden="true"
      >
        <line
          x1="0"
          y1="25"
          x2="320"
          y2="25"
          stroke="var(--ui-border-200)"
          stroke-width="1"
        />
        <line
          x1="0"
          y1="60"
          x2="320"
          y2="60"
          stroke="var(--ui-border-200)"
          stroke-width="1"
        />
        <line
          x1="0"
          y1="95"
          x2="320"
          y2="95"
          stroke="var(--ui-border-200)"
          stroke-width="1"
        />
        <path
          d="M0 78 C45 30, 75 28, 115 58 C155 86, 195 16, 240 34 C275 48, 295 24, 320 38 L320 110 L0 110 Z"
          fill="var(--ui-border-200)"
          fill-opacity="0.55"
        />
        <path
          d="M0 78 C45 30, 75 28, 115 58 C155 86, 195 16, 240 34 C275 48, 295 24, 320 38"
          fill="none"
          stroke="var(--ui-border-300)"
          stroke-width="2.5"
          stroke-linecap="round"
        />
        <path
          d="M0 94 C50 68, 85 72, 130 82 C175 92, 215 56, 260 66 C290 72, 305 60, 320 68 L320 110 L0 110 Z"
          fill="var(--ui-border-200)"
          fill-opacity="0.4"
        />
      </svg>
      <div class="flex justify-between gap-2">
        <span
          v-for="n in 4"
          :key="n"
          class="bg-border-200 h-2 w-8 animate-pulse rounded-full"
        />
      </div>
    </template>

    <template v-else-if="props.type === 'line'">
      <div class="flex items-center justify-end gap-2">
        <span class="bg-border-200 h-2.5 w-14 animate-pulse rounded-full" />
        <span class="bg-border-200 h-2.5 w-12 animate-pulse rounded-full" />
      </div>
      <svg
        viewBox="0 0 320 110"
        preserveAspectRatio="none"
        class="my-2 w-full flex-1 animate-pulse"
        aria-hidden="true"
      >
        <line
          x1="0"
          y1="25"
          x2="320"
          y2="25"
          stroke="var(--ui-border-200)"
          stroke-width="1"
        />
        <line
          x1="0"
          y1="60"
          x2="320"
          y2="60"
          stroke="var(--ui-border-200)"
          stroke-width="1"
        />
        <line
          x1="0"
          y1="95"
          x2="320"
          y2="95"
          stroke="var(--ui-border-200)"
          stroke-width="1"
        />
        <polyline
          points="12,82 72,44 132,62 192,26 252,42 308,18"
          fill="none"
          stroke="var(--ui-border-300)"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <polyline
          points="12,92 72,76 132,84 192,60 252,70 308,54"
          fill="none"
          stroke="var(--ui-border-200)"
          stroke-width="2"
          stroke-dasharray="4 4"
        />
        <circle
          v-for="[cx, cy] in [
            [12, 82],
            [72, 44],
            [132, 62],
            [192, 26],
            [252, 42],
            [308, 18]
          ]"
          :key="cx"
          :cx="cx"
          :cy="cy"
          r="3.5"
          fill="var(--ui-border-300)"
        />
      </svg>
      <div class="flex justify-between gap-2">
        <span
          v-for="n in 5"
          :key="n"
          class="bg-border-200 h-2 w-7 animate-pulse rounded-full"
        />
      </div>
    </template>

    <template v-else-if="props.type === 'donut'">
      <div class="flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 120 120"
          class="size-28 animate-pulse"
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="42"
            fill="none"
            stroke="var(--ui-border-200)"
            stroke-width="16"
          />
          <circle
            cx="60"
            cy="60"
            r="42"
            fill="none"
            stroke="var(--ui-border-300)"
            stroke-width="16"
            stroke-dasharray="110 264"
            stroke-linecap="round"
            transform="rotate(-90 60 60)"
          />
        </svg>
      </div>
      <div class="flex items-center justify-center gap-3">
        <span
          v-for="n in 3"
          :key="n"
          class="bg-border-200 h-2.5 w-12 animate-pulse rounded-full"
        />
      </div>
    </template>

    <template v-else-if="props.type === 'gauge'">
      <div class="relative flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 160 124"
          class="h-32 w-40 animate-pulse"
          aria-hidden="true"
        >
          <path
            d="M 30 98 A 56 56 0 1 1 130 98"
            fill="none"
            stroke="var(--ui-border-200)"
            stroke-width="14"
            stroke-linecap="round"
            pathLength="100"
          />
          <path
            d="M 30 98 A 56 56 0 1 1 130 98"
            fill="none"
            stroke="var(--ui-border-300)"
            stroke-width="14"
            stroke-linecap="round"
            pathLength="100"
            stroke-dasharray="72 100"
          />
        </svg>
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-1.5 pt-4">
          <span class="bg-border-300 h-5 w-12 animate-pulse rounded-(--ui-radius-sm)" />
          <span class="bg-border-200 h-2.5 w-20 animate-pulse rounded-full" />
        </div>
      </div>
    </template>

    <template v-else-if="props.type === 'radar'">
      <div class="flex flex-1 items-center justify-center">
        <svg
          viewBox="0 0 140 130"
          class="h-36 w-36 animate-pulse"
          aria-hidden="true"
        >
          <polygon
            points="70,12 124,50 104,112 36,112 16,50"
            fill="none"
            stroke="var(--ui-border-200)"
            stroke-width="1.5"
          />
          <polygon
            points="70,32 106,58 92,98 48,98 34,58"
            fill="none"
            stroke="var(--ui-border-200)"
            stroke-width="1.5"
          />
          <polygon
            points="70,22 114,54 96,104 44,96 28,56"
            fill="var(--ui-border-200)"
            fill-opacity="0.55"
            stroke="var(--ui-border-300)"
            stroke-width="2"
          />
        </svg>
      </div>
      <div class="flex items-center justify-center gap-3">
        <span class="bg-border-200 h-2.5 w-14 animate-pulse rounded-full" />
        <span class="bg-border-200 h-2.5 w-14 animate-pulse rounded-full" />
      </div>
    </template>

    <template v-else-if="props.type === 'funnel'">
      <div class="flex flex-1 flex-col items-center justify-center gap-2 py-1">
        <div
          v-for="(width, idx) in FUNNEL_WIDTHS"
          :key="idx"
          class="bg-border-200 flex h-(--ui-control-h-sm) animate-pulse items-center justify-center rounded-(--ui-radius-xs)"
          :style="{ width, opacity: 1 - idx * 0.12 }"
        >
          <span class="bg-border-300 h-2 w-12 rounded-full" />
        </div>
      </div>
    </template>

    <template v-else-if="props.type === 'heatmap'">
      <div class="flex justify-between gap-2">
        <span
          v-for="n in 4"
          :key="n"
          class="bg-border-200 h-2 w-8 animate-pulse rounded-full"
        />
      </div>
      <div class="my-2 grid flex-1 grid-cols-12 gap-1">
        <div
          v-for="(level, idx) in HEATMAP_CELLS"
          :key="idx"
          class="bg-border-200 animate-pulse rounded-[2px]"
          :style="{ opacity: 0.35 + level * 0.2 }"
        />
      </div>
    </template>

    <template v-else-if="props.type === 'sparkline'">
      <svg
        viewBox="0 0 200 40"
        preserveAspectRatio="none"
        class="h-full w-full animate-pulse"
        aria-hidden="true"
      >
        <path
          d="M0 30 Q30 14, 60 22 T120 14 T180 18 L200 8"
          fill="none"
          stroke="var(--ui-border-300)"
          stroke-width="2.5"
          stroke-linecap="round"
        />
      </svg>
    </template>

    <template v-else-if="props.horizontal">
      <div class="flex flex-1 flex-col justify-center gap-2.5">
        <div
          v-for="(width, idx) in HORIZONTAL_BARS"
          :key="idx"
          class="flex items-center gap-2"
        >
          <span class="bg-border-200 h-2.5 w-8 shrink-0 animate-pulse rounded-full" />
          <div
            class="bg-border-200 h-4 animate-pulse rounded-e-(--ui-radius-sm)"
            :style="{ width: `${width}%` }"
          />
        </div>
      </div>
    </template>

    <template v-else>
      <div class="flex items-center justify-end gap-2">
        <span class="bg-border-200 h-2.5 w-14 animate-pulse rounded-full" />
        <span class="bg-border-200 h-2.5 w-14 animate-pulse rounded-full" />
      </div>
      <div
        class="border-border-200 my-2 flex flex-1 items-end justify-around gap-3 border-b px-2 pt-2"
      >
        <div
          v-for="(height, idx) in VERTICAL_BARS"
          :key="idx"
          class="bg-border-200 max-w-8 flex-1 animate-pulse rounded-t-(--ui-radius-sm)"
          :style="{ height: `${height}%` }"
        />
      </div>
      <div class="flex justify-around gap-2 px-2">
        <span
          v-for="n in 6"
          :key="n"
          class="bg-border-200 h-2 w-6 animate-pulse rounded-full"
        />
      </div>
    </template>
  </div>
</template>
