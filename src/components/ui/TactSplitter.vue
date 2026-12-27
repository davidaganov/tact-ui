<script setup lang="ts">
import { SplitterGroup, SplitterPanel, SplitterResizeHandle } from "reka-ui"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = withDefaults(
  defineProps<{
    label: string
    direction?: "horizontal" | "vertical"
    defaultSize?: number
    min?: number
    max?: number
    collapsible?: boolean
    disabled?: boolean
    ui?: UiParts<"Splitter">
  }>(),
  { direction: "horizontal", defaultSize: 35, min: 15, max: 85, ui: undefined }
)
const emit = defineEmits<{ layout: [sizes: number[]] }>()
const part = useUiParts("Splitter", props)
const handleLayout = (sizes: number[]) => emit("layout", sizes)
</script>
<template>
  <splitter-group
    :direction="props.direction"
    :class="
      part(
        'root',
        'min-w-0 rounded-(--ui-card-radius) border border-border-200 bg-surface text-sm text-fg'
      )
    "
    @layout="handleLayout"
  >
    <splitter-panel
      :default-size="Math.min(props.max, Math.max(props.min, props.defaultSize))"
      :min-size="props.min"
      :max-size="props.max"
      :collapsible="props.collapsible"
      :class="part('panel', 'min-w-0 min-h-0')"
    >
      <slot name="first" />
    </splitter-panel>
    <splitter-resize-handle
      :aria-label="props.label"
      :disabled="props.disabled"
      :tabindex="props.disabled ? -1 : 0"
      :class="
        part(
          'handle',
          'flex shrink-0 touch-none items-center justify-center bg-surface-100 hover:bg-primary-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary',
          props.direction === 'horizontal' ? 'w-3 cursor-col-resize' : 'h-3 cursor-row-resize',
          props.disabled && 'cursor-not-allowed'
        )
      "
    >
      <span
        aria-hidden="true"
        class="rounded-xs bg-border-300"
        :class="props.direction === 'horizontal' ? 'h-8 w-1' : 'h-1 w-8'"
      />
    </splitter-resize-handle>
    <splitter-panel
      :min-size="100 - props.max"
      :class="part('panel', 'min-w-0 min-h-0')"
    >
      <slot name="second" />
    </splitter-panel>
  </splitter-group>
</template>
