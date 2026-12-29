<script setup lang="ts">
import { computed, type HTMLAttributes, nextTick, ref, watch } from "vue"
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
    virtualCount?: number
    virtualRowHeight?: number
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
    virtualCount: undefined,
    virtualRowHeight: 32,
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
const viewportHeight = ref(0)
const scrollTop = ref(0)
const handleScroll = (event: Event) => {
  if (event.target instanceof HTMLElement) scrollTop.value = event.target.scrollTop
}
const rowHeight = computed(() => Math.max(1, props.virtualRowHeight))
const start = computed(() => Math.max(0, Math.floor(scrollTop.value / rowHeight.value) - 3))
const end = computed(() =>
  Math.min(
    props.virtualCount ?? 0,
    start.value + Math.ceil(viewportHeight.value / rowHeight.value) + 7
  )
)
const virtualRows = computed(() =>
  Array.from({ length: Math.max(0, end.value - start.value) }, (_, offset) => start.value + offset)
)
const measureEdges = () => {
  viewportHeight.value = viewport.value?.clientHeight ?? 0
  if (edgeFade.value) measure()
}
useResizeObserver(viewport, measureEdges)
useResizeObserver(observedContent, measureEdges)

watch(
  () => [props.virtualCount, rowHeight.value, viewportHeight.value] as const,
  () => {
    if (props.virtualCount === undefined) return
    const maxScroll = Math.max(0, props.virtualCount * rowHeight.value - viewportHeight.value)
    if (scrollTop.value > maxScroll) {
      scrollTop.value = maxScroll
      if (viewport.value && viewport.value.scrollTop > maxScroll) {
        viewport.value.scrollTop = maxScroll
      }
    }
  }
)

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
  maxHeight:
    props.maxHeight ?? (props.virtualCount !== undefined && !props.height ? "16rem" : undefined)
}))

const viewportStyle = computed(() => ({
  ...(props.virtualCount !== undefined && {
    maxHeight: props.height || props.maxHeight || "16rem"
  }),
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
      :data-ui-virtual-scroll="props.virtualCount !== undefined ? '' : undefined"
      :class="
        part(
          'viewport',
          'min-h-0 w-full flex-1 rounded-[inherit] outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
          !showHorizontal && '[&>div]:!block',
          props.viewportClass
        )
      "
      :style="viewportStyle"
      @scroll="handleScroll"
    >
      <div
        v-if="props.virtualCount !== undefined"
        class="relative"
        :style="{ height: props.virtualCount * rowHeight + 'px' }"
      >
        <div
          v-for="index in virtualRows"
          :key="index"
          class="absolute inset-x-0 overflow-hidden"
          :style="{ top: index * rowHeight + 'px', height: rowHeight + 'px' }"
        >
          <slot
            name="row"
            :index="index"
          />
        </div>
      </div>
      <slot v-else />
    </scroll-area-viewport>

    <scroll-area-scrollbar
      v-if="showVertical"
      orientation="vertical"
      class="z-20 flex w-2 touch-none p-0.5 py-2 transition-opacity duration-150 select-none data-[state=hidden]:opacity-0 data-[state=visible]:opacity-100"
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
      class="z-20 flex h-2 flex-col touch-none p-0.5 px-2 transition-opacity duration-150 select-none data-[state=hidden]:opacity-0 data-[state=visible]:opacity-100"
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
