<script setup lang="ts">
import { computed, type HTMLAttributes, nextTick, ref } from "vue"
import {
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport
} from "reka-ui"
import { useResizeObserver, useScroll } from "@vueuse/core"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"ScrollBlock">
    edgeFade?: boolean
    type?: "auto" | "always" | "scroll" | "hover"
    orientation?: "vertical" | "horizontal" | "both"
    width?: string
    height?: string
    maxHeight?: string
    offsetX?: number
    offsetY?: number
    class?: HTMLAttributes["class"]
    viewportClass?: HTMLAttributes["class"]
  }>(),
  {
    ui: undefined,
    edgeFade: undefined,
    type: "hover",
    orientation: "vertical",
    width: undefined,
    height: undefined,
    maxHeight: undefined,
    offsetX: 0,
    offsetY: 0,
    class: undefined,
    viewportClass: undefined
  }
)

const viewportRef = ref<InstanceType<typeof ScrollAreaViewport> | null>(null)

// The viewport is the element that scrolls. `$el` is not: the component has two root nodes.
const contentElement = (): HTMLElement | null => viewportRef.value?.viewportElement ?? null

const part = useUiParts("ScrollBlock", props)
const { components } = useUiKitConfig()
const edgeFade = computed(() => props.edgeFade ?? components.value.ScrollBlock?.edgeFade ?? false)
const viewport = computed(contentElement)
const observedContent = computed(() => {
  const el = viewport.value?.firstElementChild
  return el && (el instanceof HTMLElement || el instanceof SVGElement) ? el : null
})
const { arrivedState, measure } = useScroll(viewport)
const measureEdges = () => {
  if (edgeFade.value) measure()
}
useResizeObserver(viewport, measureEdges)
useResizeObserver(observedContent, measureEdges)

const scrollToBottom = async () => {
  await nextTick()
  const viewport = contentElement()
  if (viewport) viewport.scrollTop = viewport.scrollHeight
}

const showVertical = computed(
  () => props.orientation === "vertical" || props.orientation === "both"
)
const showHorizontal = computed(
  () => props.orientation === "horizontal" || props.orientation === "both"
)

// The root is `overflow-hidden`, not `overflow-clip`: in flex and grid layouts only a scroll container
// may become smaller than its content, and a block that keeps its full size has nothing to scroll
const rootStyle = computed(() => ({
  width: props.width,
  height: props.height,
  maxHeight: props.maxHeight
}))

const viewportStyle = computed(() => ({
  paddingRight: props.offsetX ? `${props.offsetX}px` : undefined,
  paddingBottom: props.offsetY ? `${props.offsetY}px` : undefined,
  maskImage:
    edgeFade.value && showVertical.value && (!arrivedState.top || !arrivedState.bottom)
      ? `linear-gradient(to bottom, ${arrivedState.top ? "black" : "transparent"}, black min(40px, 25%), black max(calc(100% - 40px), 75%), ${arrivedState.bottom ? "black" : "transparent"})`
      : undefined
}))

defineExpose({ scrollToBottom, contentElement })
</script>

<template>
  <scroll-area-root
    :type="props.type"
    :class="part('root', 'relative flex flex-col overflow-hidden', props.class)"
    :style="rootStyle"
  >
    <scroll-area-viewport
      ref="viewportRef"
      :class="
        part(
          'viewport',
          'min-h-0 w-full flex-1 rounded-[inherit] outline-none',
          !showHorizontal && '[&>div]:!block',
          props.viewportClass
        )
      "
      :style="viewportStyle"
    >
      <slot />
    </scroll-area-viewport>

    <scroll-area-scrollbar
      v-if="showVertical"
      orientation="vertical"
      class="z-20 flex w-2.5 touch-none p-0.5 py-2 transition-opacity duration-150 select-none data-[state=hidden]:opacity-0 data-[state=visible]:opacity-100"
    >
      <scroll-area-thumb
        :class="
          part(
            'thumb',
            'bg-fg-400/40 hover:bg-fg-500/65 relative flex-1 rounded-full transition-colors'
          )
        "
      />
    </scroll-area-scrollbar>

    <scroll-area-scrollbar
      v-if="showHorizontal"
      orientation="horizontal"
      class="z-20 flex h-2.5 flex-col touch-none p-0.5 px-2 transition-opacity duration-150 select-none data-[state=hidden]:opacity-0 data-[state=visible]:opacity-100"
    >
      <scroll-area-thumb
        :class="
          part(
            'thumb',
            'bg-fg-400/40 hover:bg-fg-500/65 relative flex-1 rounded-full transition-colors'
          )
        "
      />
    </scroll-area-scrollbar>

    <scroll-area-corner v-if="showVertical && showHorizontal" />
  </scroll-area-root>
</template>
