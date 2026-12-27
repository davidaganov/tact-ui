<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue"
import TactTransition from "./TactTransition.vue"

const props = withDefaults(defineProps<{ name?: "fade" | "slide-up" | "scale" }>(), {
  name: "slide-up"
})
const root = ref<HTMLElement>()
const shown = ref(true)
let observer: IntersectionObserver | undefined
let frame = 0
onMounted(() => {
  if (
    !root.value ||
    !window.IntersectionObserver ||
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  )
    return
  shown.value = false
  observer = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      frame = requestAnimationFrame(() => {
        shown.value = true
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
  <div ref="root">
    <tact-transition
      :name="props.name"
      appear
    >
      <div v-show="shown"><slot /></div>
    </tact-transition>
  </div>
</template>
