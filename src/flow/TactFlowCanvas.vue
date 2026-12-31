<script setup lang="ts">
import {
  type Connection,
  type Edge,
  type Node,
  type NodeDragEvent,
  VueFlow,
  type VueFlowInstance
} from "@xyflow/vue"
import { computed, onMounted, ref, shallowRef, useId, useTemplateRef, watch } from "vue"
import { Link2, Maximize, Minus, Plus, Trash2 } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactPopover from "../components/ui/TactPopover.vue"
import { useFlowLabels } from "./config"
import { flowDragType, removeFlowSelection, validateFlowConnection } from "./graph"
import TactFlowEdge from "./TactFlowEdge.vue"
import TactFlowNode from "./TactFlowNode.vue"
import TactFlowPalette from "./TactFlowPalette.vue"
import type {
  FlowChange,
  FlowConnection,
  FlowEdge,
  FlowGraph,
  FlowNode,
  FlowPosition,
  FlowSelection,
  FlowTemplate,
  FlowViewport
} from "./types"

const props = withDefaults(
  defineProps<{
    nodes: FlowNode[]
    edges: FlowEdge[]
    viewport?: FlowViewport
    readonly?: boolean
    disabled?: boolean
    loading?: boolean
    preventCycles?: boolean
    validateConnection?: (connection: FlowConnection, graph: FlowGraph) => boolean
    palette?: FlowTemplate[]
    controls?: boolean
    grid?: "dots" | "lines" | "none"
    snap?: number
    minZoom?: number
    maxZoom?: number
    fitOnMount?: boolean
    pan?: boolean
    zoomOnScroll?: boolean
    compact?: boolean
    vertical?: boolean
    virtualize?: boolean
    curve?: "bezier" | "step"
    animated?: boolean
    height?: string
    label?: string
    ui?: Partial<Record<"root" | "toolbar" | "node" | "edge" | "empty", string>>
  }>(),
  {
    viewport: undefined,
    validateConnection: undefined,
    palette: undefined,
    label: undefined,
    ui: undefined,
    controls: true,
    grid: "dots",
    snap: 0,
    minZoom: 0.15,
    maxZoom: 3,
    pan: true,
    zoomOnScroll: true,
    curve: "bezier",
    height: "26rem"
  }
)
const emit = defineEmits<{
  "update:nodes": [value: FlowNode[]]
  "update:edges": [value: FlowEdge[]]
  "update:viewport": [value: FlowViewport]
  change: [value: FlowChange]
  selection: [value: FlowSelection]
  reject: [value: FlowConnection]
  ready: []
}>()
const labels = useFlowLabels()
const root = useTemplateRef("root")
const engine = shallowRef<VueFlowInstance>()
const mounted = ref(false)
const id = useId()
const locked = computed(() => props.readonly || props.disabled || props.loading)
const selected = ref<FlowSelection>({ nodes: [], edges: [] })
const hasSelection = computed(() => selected.value.nodes.length + selected.value.edges.length > 0)
const graph = computed(() => ({ nodes: props.nodes, edges: props.edges }))
const nodeMap = computed(() => new Map(props.nodes.map((n) => [n.id, n])))
const edgeMap = computed(() => new Map(props.edges.map((e) => [e.id, e])))
const renderedNodes = shallowRef<Node[]>([])
const renderedEdges = shallowRef<Edge[]>([])
const syncNodes = () => {
  renderedNodes.value = props.nodes.map((n) => ({
    id: n.id,
    type: "tact",
    position: { ...n.position },
    data: {},
    ariaLabel: n.label,
    selected: selected.value.nodes.includes(n.id)
  }))
}
watch(() => props.nodes, syncNodes, { immediate: true, deep: true })
watch(
  () => [props.edges, props.animated],
  () => {
    renderedEdges.value = props.edges.map((e) => ({
      ...e,
      type: "tact",
      animated: e.animated ?? props.animated,
      selected: selected.value.edges.includes(e.id)
    }))
  },
  { immediate: true, deep: true }
)
const camera = ref({ x: 0, y: 0, zoom: 1, ...props.viewport })
watch([() => props.viewport?.x, () => props.viewport?.y, () => props.viewport?.zoom], () => {
  if (props.viewport) camera.value = { ...props.viewport }
})
const ready = (instance: VueFlowInstance) => {
  engine.value = instance
  emit("ready")
}
const fit = () => engine.value?.fitView({ padding: 0.2 })
const zoomIn = () => engine.value?.zoomIn()
const zoomOut = () => engine.value?.zoomOut()
const project = (position: FlowPosition) => engine.value?.screenToFlowPosition(position) ?? position
const commit = (action: FlowChange["action"], next: FlowGraph) => {
  if (locked.value) return
  if (next.nodes !== props.nodes) emit("update:nodes", next.nodes)
  if (next.edges !== props.edges) emit("update:edges", next.edges)
  emit("change", { action, ...next })
}
const select = ({ nodes, edges }: { nodes: { id: string }[]; edges: { id: string }[] }) => {
  selected.value = { nodes: nodes.map((n) => n.id), edges: edges.map((e) => e.id) }
  emit("selection", selected.value)
}
const remove = () => {
  if (locked.value || !hasSelection.value) return
  const next = removeFlowSelection(graph.value, selected.value)
  select({ nodes: [], edges: [] })
  commit("delete", next)
}
const move = ({ nodes }: Pick<NodeDragEvent, "nodes">) => {
  const moved = new Map(nodes.map((n) => [n.id, n.position]))
  let changed = false
  const next = props.nodes.map((n) => {
    const p = moved.get(n.id)
    if (!p || (n.position.x === p.x && n.position.y === p.y)) return n
    changed = true
    return { ...n, position: { ...p } }
  })
  if (changed) commit("move", { nodes: next, edges: props.edges })
}
const insert = (template: FlowTemplate, position?: FlowPosition) => {
  const bounds = root.value?.getBoundingClientRect()
  if (locked.value || !bounds) return
  const point =
    position ?? project({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 })
  const node: FlowNode = {
    ...JSON.parse(JSON.stringify(template)),
    id: crypto.randomUUID(),
    position: { ...point }
  }
  while (
    props.nodes.some((n) => n.position.x === node.position.x && n.position.y === node.position.y)
  ) {
    node.position.y += props.snap || 24
  }
  commit("insert", { nodes: [...props.nodes, node], edges: props.edges })
}
const drop = (event: DragEvent) => {
  const type = event.dataTransfer?.getData(flowDragType)
  const template = props.palette?.find((item) => item.type === type)
  if (template) insert(template, project({ x: event.clientX, y: event.clientY }))
}
const open = ref(false)
const invalid = ref(false)
const connect = (connection: Connection) => {
  if (locked.value) return false
  const link = {
    source: connection.source,
    target: connection.target,
    sourceHandle: connection.sourceHandle ?? "",
    targetHandle: connection.targetHandle ?? ""
  }
  if (
    !validateFlowConnection(graph.value, link, props.preventCycles) ||
    props.validateConnection?.(link, graph.value) === false
  ) {
    invalid.value = true
    emit("reject", link)
    return false
  }
  invalid.value = false
  open.value = false
  commit("connect", {
    nodes: props.nodes,
    edges: [...props.edges, { ...link, id: crypto.randomUUID() }]
  })
  return true
}
const options = computed(() =>
  props.nodes.flatMap((n) =>
    n.ports.map((p) => ({
      node: n.id,
      port: p.id,
      label: n.label + " · " + (p.label ?? p.id),
      direction: p.direction
    }))
  )
)
const outputs = computed(() => options.value.filter((p) => p.direction === "output"))
const inputs = computed(() => options.value.filter((p) => p.direction === "input"))
const from = ref(0)
const to = ref(0)
const pair = () => {
  const a = outputs.value[from.value],
    b = inputs.value[to.value]
  if (a && b)
    connect({ source: a.node, target: b.node, sourceHandle: a.port, targetHandle: b.port })
}
watch(open, () => {
  invalid.value = false
  from.value = 0
  to.value = 0
})
const key = (event: KeyboardEvent) => {
  if (
    event.target instanceof Element &&
    event.target.closest("input,textarea,select,[contenteditable],button")
  )
    return
  if (event.key === "Escape") {
    engine.value?.cancelConnection()
    engine.value?.removeSelectedNodes()
    engine.value?.removeSelectedEdges()
    invalid.value = false
  }
  if (
    (event.key === "Delete" || event.key === "Backspace") &&
    hasSelection.value &&
    !locked.value
  ) {
    event.preventDefault()
    remove()
  }
}
const commitKeyboardMove = (event: KeyboardEvent) => {
  if (
    !locked.value &&
    event.key.startsWith("Arrow") &&
    event.target instanceof Element &&
    event.target.matches(".vue-flow__node")
  )
    move({ nodes: renderedNodes.value })
}
const gridStyle = computed(() => {
  const size = (props.snap || 20) * camera.value.zoom
  const line = "var(--ui-border-200)"
  return {
    backgroundPosition: camera.value.x + "px " + camera.value.y + "px",
    backgroundSize: size + "px " + size + "px",
    backgroundImage:
      props.grid === "none"
        ? "none"
        : props.grid === "dots"
          ? "radial-gradient(" + line + " 1px, transparent 1px)"
          : "linear-gradient(" +
            line +
            " 1px, transparent 1px), linear-gradient(90deg," +
            line +
            " 1px, transparent 1px)"
  }
})
defineExpose({ fit, zoomIn, zoomOut, project, insert, connect, remove, selected })
onMounted(() => {
  mounted.value = true
})
</script>
<template>
  <section
    ref="root"
    data-ui-flow
    role="group"
    class="ui-panel relative isolate w-full overflow-hidden rounded-(--ui-card-radius)"
    :class="props.ui?.root"
    :style="{ height: props.height, ...gridStyle }"
    :aria-label="props.label ?? labels.canvas"
    :aria-busy="props.loading"
    :inert="props.disabled || props.loading"
    @keydown="key"
    @keyup="commitKeyboardMove"
    @dragover.prevent
    @drop.prevent="drop"
  >
    <vue-flow
      v-if="mounted"
      :id="id"
      v-model:nodes="renderedNodes"
      v-model:edges="renderedEdges"
      v-model:viewport="camera"
      :default-viewport="props.viewport"
      :fit-view="props.fitOnMount && !props.viewport"
      :nodes-draggable="!locked"
      :nodes-connectable="!locked"
      :edges-reconnectable="false"
      :delete-key-code="null"
      :snap-to-grid="props.snap > 0"
      :snap-grid="[props.snap || 1, props.snap || 1]"
      :min-zoom="props.minZoom"
      :max-zoom="props.maxZoom"
      :pan-on-drag="props.pan"
      :zoom-on-scroll="props.zoomOnScroll"
      :only-render-visible-elements="props.virtualize"
      attribution-position="bottom-left"
      @init="ready"
      @node-drag-stop="move"
      @selection-drag-stop="move"
      @selection-change="select"
      @connect="connect"
      @viewport-change-end="emit('update:viewport', $event)"
    >
      <template #node-tact="item">
        <tact-flow-node
          v-if="nodeMap.has(item.id)"
          :node="nodeMap.get(item.id)!"
          :readonly="locked"
          :compact="props.compact"
          :vertical="props.vertical"
          :selected="item.selected"
          :class="props.ui?.node"
        >
          <template
            v-if="$slots.node"
            #default="context"
          >
            <slot
              name="node"
              v-bind="context"
            />
          </template>
        </tact-flow-node>
      </template>
      <template #edge-tact="item">
        <slot
          v-if="edgeMap.has(item.id)"
          name="edge"
          :edge="edgeMap.get(item.id)!"
          :geometry="item"
        >
          <tact-flow-edge
            :edge="{ curve: props.curve, ...edgeMap.get(item.id)! }"
            :source-x="item.sourceX"
            :source-y="item.sourceY"
            :target-x="item.targetX"
            :target-y="item.targetY"
            :source-position="item.sourcePosition"
            :target-position="item.targetPosition"
            :selected="item.selected"
            :class="props.ui?.edge"
          />
        </slot>
      </template>
      <slot
        :fit="fit"
        :insert="insert"
        :connect="connect"
        :selected="selected"
      />
    </vue-flow>
    <div
      v-if="props.loading || !props.nodes.length"
      class="pointer-events-none absolute inset-0 grid place-items-center text-sm text-fg-500"
      :class="props.ui?.empty"
    >
      <slot
        v-if="props.loading"
        name="loading"
      >
        <div class="bg-surface-100 w-1/3 rounded-(--ui-radius-md) p-6 motion-safe:animate-pulse" />
      </slot>
      <slot
        v-else
        name="empty"
      >
        {{ labels.empty }}
      </slot>
    </div>
    <div
      v-if="props.controls"
      data-ui-panel="dropdown"
      class="bg-surface absolute top-2 start-2 z-10 flex max-w-[95%] flex-wrap items-center gap-1 rounded-(--ui-dropdown-radius) border border-border-200 p-1 shadow-1"
      :class="props.ui?.toolbar"
    >
      <slot
        name="toolbar"
        :fit="fit"
        :zoom-in="zoomIn"
        :zoom-out="zoomOut"
        :insert="insert"
        :remove="remove"
        :selected="selected"
      >
        <tact-flow-palette
          v-if="!locked && props.palette?.length"
          :items="props.palette"
          @insert="insert"
        />
        <tact-button
          v-for="tool in [
            { icon: Minus, label: labels.out, run: zoomOut },
            { icon: Plus, label: labels.in, run: zoomIn },
            { icon: Maximize, label: labels.fit, run: fit }
          ]"
          :key="tool.label"
          icon-only
          size="sm"
          variant="ghost"
          color="neutral"
          :aria-label="tool.label"
          :title="tool.label"
          @click="tool.run"
        >
          <component
            :is="tool.icon"
            :size="16"
          />
        </tact-button>
        <template v-if="!locked">
          <tact-popover
            v-model:open="open"
            align="start"
          >
            <template #trigger>
              <tact-button
                icon-only
                size="sm"
                color="neutral"
                variant="ghost"
                :aria-label="labels.connect"
                :title="labels.connect"
                :disabled="!outputs.length || !inputs.length"
              >
                <link2 :size="16" />
              </tact-button>
            </template>
            <form
              class="grid gap-3 p-3 text-sm"
              @submit.prevent="pair"
            >
              <label
                v-for="(list, i) in [outputs, inputs]"
                :key="i"
                :for="id + '-port-' + i"
                class="grid gap-1"
              >
                {{ i ? labels.target : labels.source }}
                <select
                  :id="id + '-port-' + i"
                  :value="i ? to : from"
                  class="ios-field-text bg-(--ui-input-bg) text-fg h-(--ui-control-h-sm) min-w-0 rounded-(--ui-input-radius) border border-(--ui-input-border) px-2 text-sm focus-visible:ring-2 focus-visible:ring-primary"
                  @change="
                    i
                      ? (to = ($event.target as HTMLSelectElement).selectedIndex)
                      : (from = ($event.target as HTMLSelectElement).selectedIndex)
                  "
                >
                  <option
                    v-for="(option, index) in list"
                    :key="index"
                    :value="index"
                  >
                    {{ option.label }}
                  </option>
                </select>
              </label>
              <span
                v-if="invalid"
                role="alert"
                class="text-danger-ink"
              >
                {{ labels.invalid }}
              </span>
              <tact-button
                type="submit"
                size="sm"
              >
                {{ labels.connect }}
              </tact-button>
            </form>
          </tact-popover>
          <tact-button
            icon-only
            size="sm"
            color="neutral"
            variant="ghost"
            :aria-label="labels.remove"
            :disabled="!hasSelection"
            @click="remove"
          >
            <trash2 :size="16" />
          </tact-button>
        </template>
      </slot>
    </div>
    <div
      v-if="invalid && !open"
      role="alert"
      class="bg-surface text-danger-ink absolute bottom-2 start-2 rounded-(--ui-radius-md) p-2 text-sm"
    >
      {{ labels.invalid }}
    </div>
  </section>
</template>
<style scoped>
[data-ui-flow] :deep(.vue-flow) {
  --xy-handle-background-color: var(--ui-primary-500);
  --xy-edge-stroke: var(--ui-fg-500);
  --xy-connectionline-stroke: var(--ui-primary-500);
  --xy-attribution-background-color: var(--ui-surface);
}
[data-ui-flow] :deep(.vue-flow__handle) {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 50%;
  border: 2px solid var(--ui-surface);
}
[data-ui-flow] :deep(.vue-flow__edge-text) {
  fill: var(--ui-fg);
  font-size: 0.75rem;
}
[data-ui-flow] :deep(.vue-flow__edge-textbg) {
  fill: var(--ui-surface);
}
[data-ui-flow] :deep(.vue-flow__attribution) {
  background: var(--ui-surface);
  color: var(--ui-fg-700);
}
[data-ui-flow] :deep(.vue-flow__attribution a) {
  color: var(--ui-fg-700);
}
@media (prefers-reduced-motion: reduce) {
  [data-ui-flow] :deep(.vue-flow__edge path) {
    animation: none !important;
  }
}
</style>
