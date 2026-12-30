<script setup lang="ts">
import { computed, ref } from "vue"
import TactButton from "../components/ui/TactButton.vue"
import TactInput from "../components/ui/TactInput.vue"
import TactPopover from "../components/ui/TactPopover.vue"
import { useFlowLabels } from "./config"
import { flowDragType } from "./graph"
import type { FlowTemplate } from "./types"

const props = withDefaults(
  defineProps<{
    items: FlowTemplate[]
    disabled?: boolean
    inline?: boolean
    searchable?: boolean
    label?: string
  }>(),
  { searchable: true, label: undefined }
)
const emit = defineEmits<{ insert: [item: FlowTemplate] }>()
const labels = useFlowLabels()
const open = ref(false)
const query = ref("")
const filtered = computed(() =>
  props.items.filter((item) =>
    (item.label + " " + item.type).toLowerCase().includes(query.value.trim().toLowerCase())
  )
)
const choose = (item: FlowTemplate) => {
  if (props.disabled) return
  emit("insert", item)
  open.value = false
  query.value = ""
}
const drag = (event: DragEvent, item: FlowTemplate) => {
  event.dataTransfer?.setData(flowDragType, item.type)
}
</script>
<template>
  <component
    :is="props.inline ? 'div' : TactPopover"
    v-model:open="open"
    align="start"
  >
    <template
      v-if="!props.inline"
      #trigger
    >
      <tact-button
        size="sm"
        :disabled="props.disabled"
      >
        {{ props.label ?? labels.add }}
      </tact-button>
    </template>
    <div class="grid gap-1 p-2">
      <tact-input
        v-if="props.searchable"
        v-model="query"
        :placeholder="labels.search"
        :aria-label="labels.search"
        :disabled="props.disabled"
        @keydown.enter.prevent="filtered[0] && choose(filtered[0])"
      />
      <tact-button
        v-for="item in filtered"
        :key="item.type"
        variant="ghost"
        size="sm"
        color="neutral"
        class="justify-start"
        :disabled="props.disabled"
        :draggable="!props.disabled"
        @dragstart="drag($event, item)"
        @dragend="open = false"
        @click="choose(item)"
      >
        <slot :item="item">{{ item.icon }} {{ item.label }}</slot>
      </tact-button>
      <span
        v-if="!filtered.length"
        class="text-fg-500 p-2 text-sm"
      >
        {{ labels.empty }}
      </span>
    </div>
  </component>
</template>
