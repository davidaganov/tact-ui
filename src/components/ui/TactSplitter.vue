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
    showHandle?: boolean
    ui?: UiParts<"Splitter">
  }>(),
  {
    direction: "horizontal",
    defaultSize: 35,
    min: 15,
    max: 85,
    showHandle: true,
    ui: undefined
  }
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
        'ui-panel min-w-0 overflow-hidden rounded-(--ui-card-radius) text-sm text-fg',
        props.direction === 'vertical' && 'min-h-56'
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
          'group relative z-10 flex shrink-0 touch-none items-center justify-center bg-border-200 transition-colors duration-(--ui-dur-fast) focus-visible:outline-none',
          props.direction === 'horizontal'
            ? 'w-px cursor-col-resize after:absolute after:inset-y-0 after:-inset-x-2 after:content-[\'\']'
            : 'h-px cursor-row-resize after:absolute after:inset-x-0 after:-inset-y-2 after:content-[\'\']',
          props.disabled
            ? 'cursor-not-allowed'
            : 'hover:bg-primary focus-visible:bg-primary data-[state=drag]:bg-primary'
        )
      "
    >
      <span
        v-if="props.showHandle"
        aria-hidden="true"
        class="pointer-events-none absolute top-1/2 left-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full bg-border-400 opacity-60 transition-[background-color,opacity] duration-(--ui-dur-fast) group-hover:bg-primary group-hover:opacity-100 group-focus-visible:bg-primary group-focus-visible:opacity-100 group-data-[state=drag]:bg-primary group-data-[state=drag]:opacity-100"
        :class="props.direction === 'horizontal' ? 'h-8 w-[3px]' : 'h-[3px] w-8'"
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
