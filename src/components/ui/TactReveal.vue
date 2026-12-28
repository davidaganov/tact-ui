<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue"
import TactTransition from "./TactTransition.vue"

const props = withDefaults(defineProps<{ name?: "fade" | "slide-up" | "scale" }>(), {
  name: "slide-up"
})
const root = ref<HTMLElement>()
const shown = ref(true)
// A hidden block takes no space, so all blocks below would come into view at once
const height = ref<string>()
let observer: IntersectionObserver | undefined
let frame = 0
onMounted(() => {
  if (
    !root.value ||
    !window.IntersectionObserver ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  )
    return
  height.value = `${root.value.offsetHeight}px`
  shown.value = false
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      frame = requestAnimationFrame(() => {
        shown.value = true
        height.value = undefined
      })
      observer?.disconnect()
    }
  })
  observer.observe(root.value)
})
onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
})
</script>
<template>
  <div
    ref="root"
    :style="{ minHeight: height }"
  >
    <tact-transition
      :name="props.name"
      appear
    >
      <div v-show="shown"><slot /></div>
    </tact-transition>
  </div>
</template>
