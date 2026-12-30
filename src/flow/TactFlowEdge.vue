<script setup lang="ts">
import { BaseEdge, getBezierPath, getSmoothStepPath, type Position } from "@xyflow/vue"
import { computed } from "vue"
import type { FlowEdge } from "./types"

const props = defineProps<{
  edge: FlowEdge
  sourceX: number
  sourceY: number
  targetX: number
  targetY: number
  sourcePosition: Position
  targetPosition: Position
  selected?: boolean
  stroke?: string
  strokeWidth?: number
}>()
const path = computed(() =>
  props.edge.curve === "step"
    ? getSmoothStepPath({ ...props, borderRadius: 0 })
    : getBezierPath(props)
)
</script>
<template>
  <base-edge
    :id="props.edge.id"
    :path="path[0]"
    :label-x="path[1]"
    :label-y="path[2]"
    :label="props.edge.label"
    label-show-bg
    :label-style="{ fill: 'var(--ui-fg)' }"
    :label-bg-style="{ fill: 'var(--ui-surface)', stroke: 'var(--ui-border-200)' }"
    :label-bg-padding="[6, 4]"
    :label-bg-border-radius="6"
    :style="{
      stroke: props.selected ? 'var(--ui-primary-500)' : (props.stroke ?? 'var(--ui-fg-500)'),
      strokeWidth: props.strokeWidth ?? 2
    }"
  />
</template>
