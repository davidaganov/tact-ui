<script setup lang="ts">
import { Handle, Position } from "@xyflow/vue"
import { computed } from "vue"
import type { FlowNode } from "./types"

const props = defineProps<{
  node: FlowNode
  selected?: boolean
  readonly?: boolean
  compact?: boolean
  vertical?: boolean
  ui?: Partial<Record<"root" | "label" | "port" | "description", string>>
}>()
const ports = computed(() =>
  (["input", "output"] as const).flatMap((direction) => {
    const items = props.node.ports.filter((p) => p.direction === direction)
    const input = direction === "input"
    return items.map((port, i) => ({
      ...port,
      input,
      position: props.vertical
        ? input
          ? Position.Top
          : Position.Bottom
        : input
          ? Position.Left
          : Position.Right,
      offset: ((i + 1) / (items.length + 1)) * 100 + "%"
    }))
  })
)
</script>
<template>
  <div
    :data-flow-node="props.node.id"
    class="ui-panel text-fg relative rounded-(--ui-radius-md)"
    :class="[
      props.compact ? 'p-2' : 'p-3',
      props.selected ? 'ring-primary ring-2' : '',
      props.node.error ? 'border-danger' : 'border-border-200',
      props.ui?.root
    ]"
  >
    <slot
      :node="props.node"
      :selected="props.selected"
    >
      <div
        class="flex items-center gap-2 text-sm font-medium"
        :class="props.ui?.label"
      >
        <slot name="icon">
          <span
            v-if="props.node.icon"
            aria-hidden="true"
            class="text-fg-700"
          >
            {{ props.node.icon }}
          </span>
        </slot>
        {{ props.node.label }}
        <span
          v-if="props.node.status"
          class="bg-surface-100 text-fg-700 rounded-(--ui-radius-xs) px-2 py-1 text-xs"
        >
          {{ props.node.status }}
        </span>
      </div>
      <p
        v-if="props.node.description && !props.compact"
        class="text-fg-500 mt-1 text-xs"
        :class="props.ui?.description"
      >
        {{ props.node.description }}
      </p>
      <p
        v-if="props.node.error"
        class="text-danger-ink mt-1 text-xs"
      >
        {{ props.node.error }}
      </p>
    </slot>
    <handle
      v-for="port in ports"
      :id="port.id"
      :key="port.id"
      :type="port.input ? 'target' : 'source'"
      :position="port.position"
      :is-connectable="!props.readonly"
      role="img"
      :aria-label="port.label || port.id"
      :title="port.label || port.id"
      :class="props.ui?.port"
      :style="{ [props.vertical ? 'left' : 'top']: port.offset }"
    />
  </div>
</template>
