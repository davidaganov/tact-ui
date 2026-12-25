<script setup lang="ts">
import { computed, type HTMLAttributes, nextTick, ref } from "vue"
import {
  ScrollAreaCorner,
  ScrollAreaRoot,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport
} from "reka-ui"
import { cn } from "../../lib/cn"

const props = withDefaults(
  defineProps<{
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

const contentElement = (): HTMLElement | null => viewportRef.value?.$el ?? null

const scrollToBottom = async () => {
  await nextTick()
  // The content grows inside the viewport, and only the viewport scrolls
  const viewport = viewportRef.value?.viewportElement
  if (viewport) viewport.scrollTop = viewport.scrollHeight
}

const showVertical = computed(
  () => props.orientation === "vertical" || props.orientation === "both"
)
const showHorizontal = computed(
  () => props.orientation === "horizontal" || props.orientation === "both"
)

const rootStyle = computed(() => ({
  width: props.width,
  height: props.height,
  maxHeight: props.maxHeight
}))

const viewportStyle = computed(() => ({
  paddingRight: props.offsetX ? `${props.offsetX}px` : undefined,
  paddingBottom: props.offsetY ? `${props.offsetY}px` : undefined
}))

defineExpose({ scrollToBottom, contentElement })
</script>

<template>
  <scroll-area-root
    :type="props.type"
    :class="cn('relative flex flex-col overflow-hidden', props.class)"
    :style="rootStyle"
  >
    <scroll-area-viewport
      ref="viewportRef"
      :class="
        cn(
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
        class="bg-fg-400/40 hover:bg-fg-500/65 relative flex-1 rounded-full transition-colors"
      />
    </scroll-area-scrollbar>

    <scroll-area-scrollbar
      v-if="showHorizontal"
      orientation="horizontal"
      class="z-20 flex h-2.5 flex-col touch-none p-0.5 px-2 transition-opacity duration-150 select-none data-[state=hidden]:opacity-0 data-[state=visible]:opacity-100"
    >
      <scroll-area-thumb
        class="bg-fg-400/40 hover:bg-fg-500/65 relative flex-1 rounded-full transition-colors"
      />
    </scroll-area-scrollbar>

    <scroll-area-corner v-if="showVertical && showHorizontal" />
  </scroll-area-root>
</template>
