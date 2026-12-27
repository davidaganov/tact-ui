<script setup lang="ts">
import { computed, defineComponent } from "vue"
import {
  TooltipArrow,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger
} from "reka-ui"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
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
    testId?: string
  }>(),
  {
    content: undefined,
    side: "top",
    delayDuration: undefined,
    testId: undefined
  }
)

const { hasTooltipProvider, tooltipDelayDuration, tooltipSkipDelayDuration } = useUiKitConfig()
const delay = computed(() => props.delayDuration ?? tooltipDelayDuration.value)
</script>

<template>
  <component
    :is="hasTooltipProvider ? PassThrough : TooltipProvider"
    v-if="props.content || $slots.content"
    :delay-duration="delay"
    :skip-delay-duration="tooltipSkipDelayDuration"
  >
    <tooltip-root
      :delay-duration="delay"
      :ignore-non-keyboard-focus="true"
    >
      <tooltip-trigger as-child>
        <slot />
      </tooltip-trigger>
      <tooltip-portal>
        <tooltip-content
          class="bg-fg-900 text-surface data-[state=delayed-open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=delayed-open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=delayed-open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-1 data-[side=left]:slide-in-from-right-1 data-[side=right]:slide-in-from-left-1 data-[side=top]:slide-in-from-bottom-1 z-(--ui-z-tooltip) max-w-xs rounded-(--ui-dropdown-radius) px-3 py-1.5 text-xs leading-snug wrap-break-word whitespace-normal shadow-(--ui-elevation-overlay) duration-150 sm:max-w-sm"
          :data-testid="props.testId"
          :side="props.side"
          :side-offset="6"
          :avoid-collisions="true"
          :collision-padding="12"
        >
          <slot name="content">{{ props.content }}</slot>
          <tooltip-arrow class="fill-fg-900" />
        </tooltip-content>
      </tooltip-portal>
    </tooltip-root>
  </component>
  <slot v-else />
</template>
