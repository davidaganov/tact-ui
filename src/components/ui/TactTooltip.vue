<script setup lang="ts">
import { computed, defineComponent, ref } from "vue"
import {
  TooltipArrow,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger
} from "reka-ui"
import { useGlassSurface } from "../../composables/useLiquidGlass"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { initFocusModality } from "../../lib/focusModality"
import type { TooltipSide } from "../../types"

const PassThrough = defineComponent({
  inheritAttrs: false,
  setup(_, { slots }) {
    return () => slots.default?.()
  }
})

const props = withDefaults(
  defineProps<{
    content?: string
    side?: TooltipSide
    delayDuration?: number
    /** Also opens with a tap. Not for buttons that do something, a finger should not show their names. */
    tap?: boolean
    testId?: string
  }>(),
  {
    content: undefined,
    side: "top",
    delayDuration: undefined,
    tap: false,
    testId: undefined
  }
)

const { hasTooltipProvider, tooltipDelayDuration, tooltipSkipDelayDuration } = useUiKitConfig()
const delay = computed(() => props.delayDuration ?? tooltipDelayDuration.value)

// A finger does not hover. A press must not close such a tooltip, otherwise a tap could not open it.
const open = ref(false)
let isTap = false
const handlePointerDown = (event: PointerEvent) => {
  isTap = props.tap && event.pointerType !== "mouse"
}
const handleClick = () => {
  if (isTap) {
    initFocusModality()
    open.value = !open.value
  }
  isTap = false
}
const { surface, glassStyle } = useGlassSurface()
</script>

<template>
  <component
    :is="hasTooltipProvider ? PassThrough : TooltipProvider"
    v-if="props.content || $slots.content"
    :delay-duration="delay"
    :skip-delay-duration="tooltipSkipDelayDuration"
  >
    <tooltip-root
      v-model:open="open"
      :delay-duration="delay"
      :disable-closing-trigger="props.tap"
      :ignore-non-keyboard-focus="true"
    >
      <tooltip-trigger
        as-child
        @pointerdown="handlePointerDown"
        @click="handleClick"
      >
        <slot />
      </tooltip-trigger>
      <tooltip-portal>
        <tooltip-content
          ref="surface"
          :style="glassStyle"
          data-ui-tooltip
          class="bg-fg-900 text-surface data-[state=delayed-open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=delayed-open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=delayed-open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 z-(--ui-z-tooltip) max-w-xs rounded-(--ui-dropdown-radius) px-3 py-1.5 text-xs leading-snug wrap-break-word whitespace-normal shadow-(--ui-elevation-overlay) duration-150 sm:max-w-sm"
          :data-testid="props.testId"
          :side="props.side"
          :side-offset="6"
          :avoid-collisions="true"
          :collision-padding="12"
        >
          <slot name="content">{{ props.content }}</slot>
          <tooltip-arrow
            data-ui-tooltip-arrow
            class="fill-fg-900"
          />
        </tooltip-content>
      </tooltip-portal>
    </tooltip-root>
  </component>
  <slot v-else />
</template>
