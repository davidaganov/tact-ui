<script setup lang="ts">
import "@xyflow/vue/base.css"
import { computed, defineAsyncComponent, ref } from "vue"
import { TactButton } from "../../../src"
import { type FlowEdge, type FlowNode, TactFlowCanvas, TactFlowPalette } from "../../../src/flow"
import { approval } from "../flowSample"

const Mini = defineAsyncComponent(() => import("../../../src/flow/minimap/TactFlowMinimap.vue"))
const props = defineProps<{ name: string; options: Record<string, unknown> }>()
const scenario = computed(() => String(props.options.scenario ?? "Editor"))
const nodes = ref<FlowNode[]>(structuredClone(approval.nodes))
const edges = ref<FlowEdge[]>(structuredClone(approval.edges))
const canvas = ref<InstanceType<typeof TactFlowCanvas>>()
const reset = () => {
  nodes.value = structuredClone(approval.nodes)
  edges.value = structuredClone(approval.edges)
}
</script>
<template>
  <div class="w-full min-w-0 space-y-3">
    <tact-flow-palette
      v-if="scenario === 'External palette'"
      :items="approval.palette"
      @insert="canvas?.insert($event)"
    />
    <tact-flow-canvas
      :key="scenario"
      ref="canvas"
      v-model:nodes="nodes"
      v-model:edges="edges"
      :palette="scenario === 'Editor' ? approval.palette : undefined"
      :readonly="scenario === 'Read only'"
      fit-on-mount
      prevent-cycles
      :snap="16"
      @change="() => {}"
    >
      <template
        v-if="scenario === 'Custom nodes'"
        #node="{ node }"
      >
        <strong class="text-fg">{{ node.label }}</strong>
        <p class="text-xs text-fg-500">{{ node.description }}</p>
      </template>
      <mini
        v-if="scenario === 'Minimap' || props.name === 'TactFlowMinimap'"
        v-bind="props.name === 'TactFlowMinimap' ? props.options : undefined"
      />
    </tact-flow-canvas>
    <tact-button
      size="xs"
      variant="ghost"
      color="neutral"
      @click="reset"
    >
      Reset graph
    </tact-button>
  </div>
</template>
