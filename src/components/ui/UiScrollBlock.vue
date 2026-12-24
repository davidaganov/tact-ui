<script setup lang="ts">
import Simplebar from "simplebar-vue"
import { computed, nextTick, onMounted, onUnmounted, ref } from "vue"

const props = defineProps<{
  offsetX?: number
  offsetY?: number
  width?: string
  height?: string
}>()

const simplebarRef = ref<{ $el?: HTMLElement } | null>(null)
const isVerticalScrollbarVisible = ref(true)

// Kept out of a ref because MutationObserver relies on private fields that break when proxied.
let observer: MutationObserver | null = null

const paddingRight = computed(() => {
  if (!props.offsetX || !isVerticalScrollbarVisible.value) return "0px"
  return `${props.offsetX}px`
})

const paddingBottom = computed(() => (props.offsetY ? `${props.offsetY}px` : "0px"))

const rootElement = () => simplebarRef.value?.$el ?? null

const contentElement = () => {
  return (rootElement()?.querySelector(".simplebar-content-wrapper") as HTMLElement | null) ?? null
}

const checkScrollbarVisibility = () => {
  const verticalTrack = rootElement()?.querySelector<HTMLElement>(
    ".simplebar-track.simplebar-vertical"
  )
  if (!verticalTrack) return
  isVerticalScrollbarVisible.value = verticalTrack.style.visibility !== "hidden"
}

const scrollToBottom = async () => {
  await nextTick()
  const content = contentElement()
  if (content) content.scrollTop = content.scrollHeight
}

onMounted(async () => {
  await nextTick()
  checkScrollbarVisibility()

  const element = rootElement()
  if (!element) return

  observer = new MutationObserver(checkScrollbarVisibility)
  observer.observe(element, {
    attributes: true,
    attributeFilter: ["style"],
    subtree: true
  })
})

onUnmounted(() => {
  observer?.disconnect()
  observer = null
})

defineExpose({ scrollToBottom, contentElement })
</script>

<template>
  <simplebar
    ref="simplebarRef"
    :style="{
      width: props.width,
      height: props.height,
      '--scroll-padding-right': paddingRight,
      '--scroll-padding-bottom': paddingBottom
    }"
  >
    <slot />
  </simplebar>
</template>

<style scoped>
:deep(.simplebar-content) {
  padding-right: var(--scroll-padding-right) !important;
  padding-bottom: var(--scroll-padding-bottom) !important;
}

:deep(.simplebar-track .simplebar-scrollbar::before) {
  background-color: var(--ui-primary);
  border-radius: 10px;
  opacity: 1;
  inset: 0;
}

:deep(.simplebar-vertical .simplebar-scrollbar::before) {
  width: 100%;
}

:deep(.simplebar-horizontal .simplebar-scrollbar::before) {
  height: 100%;
}

:deep(.simplebar-vertical),
:deep(.simplebar-horizontal) {
  border-radius: 10px;
  background-color: var(--ui-gray-300);
}

:deep(.simplebar-track.simplebar-vertical) {
  height: 100%;
  width: 6px;
}

:deep(.simplebar-track.simplebar-horizontal) {
  height: 6px;
  width: 100%;
}

:deep(.simplebar-content-wrapper) {
  outline: none;
}
</style>
