<script setup lang="ts">
import { type HTMLAttributes, watch } from "vue"
import { PopoverContent, PopoverPortal, PopoverRoot, PopoverTrigger } from "reka-ui"
import { useGlassSurface } from "../../composables/useLiquidGlass"
import { cn } from "../../lib/cn"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"

const props = withDefaults(
  defineProps<{
    side?: "top" | "right" | "bottom" | "left"
    align?: "start" | "center" | "end"
    sideOffset?: number
    width?: string
    modal?: boolean
    contentClass?: HTMLAttributes["class"]
  }>(),
  {
    side: "bottom",
    align: "end",
    sideOffset: 6,
    width: "w-64",
    modal: false,
    contentClass: undefined
  }
)

const open = defineModel<boolean>("open", { default: false })

const emit = defineEmits<{
  closeAutoFocus: [event: Event]
}>()

const handleCloseAutoFocus = (event: Event) => {
  emit("closeAutoFocus", event)
  preventPointerCloseAutoFocus(event)
}

watch(open, (isOpen) => {
  if (isOpen) initFocusModality()
})
const { surface, glassStyle } = useGlassSurface()
</script>

<template>
  <popover-root
    v-model:open="open"
    :modal="props.modal"
  >
    <popover-trigger as-child>
      <slot name="trigger" />
    </popover-trigger>
    <popover-portal>
      <popover-content
        ref="surface"
        :style="glassStyle"
        data-ui-panel="dropdown"
        :side="props.side"
        :align="props.align"
        :side-offset="props.sideOffset"
        :avoid-collisions="true"
        :collision-padding="8"
        :class="
          cn(
            'border-border-200 bg-surface text-fg shadow-3 z-(--ui-z-popover) max-w-(--reka-popover-content-available-width) max-h-(--reka-popover-content-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-2 outline-none',
            props.width,
            props.contentClass
          )
        "
        @close-auto-focus="handleCloseAutoFocus"
      >
        <slot />
      </popover-content>
    </popover-portal>
  </popover-root>
</template>
