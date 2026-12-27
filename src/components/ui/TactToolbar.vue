<script setup lang="ts">
import { ToolbarButton, ToolbarRoot } from "reka-ui"
import TactButton from "./TactButton.vue"

const props = defineProps<{
  label: string
  items: readonly { value: string; label: string; disabled?: boolean }[]
}>()
const emit = defineEmits<{ select: [value: string] }>()
const select = (value: string) => emit("select", value)
</script>
<template>
  <toolbar-root
    :aria-label="props.label"
    class="flex flex-wrap gap-2"
  >
    <toolbar-button
      v-for="item in props.items"
      :key="item.value"
      as-child
      :disabled="item.disabled"
    >
      <tact-button
        size="sm"
        variant="outline"
        :disabled="item.disabled"
        @click="() => select(item.value)"
      >
        {{ item.label }}
      </tact-button>
    </toolbar-button>
  </toolbar-root>
</template>
