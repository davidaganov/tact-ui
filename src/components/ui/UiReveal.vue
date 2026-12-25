<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue"
import UiTransition from "./UiTransition.vue"

const props = withDefaults(defineProps<{ name?: "fade" | "slide-up" | "scale" }>(), {
  name: "slide-up"
})
const root = ref<HTMLElement>()
const shown = ref(true)
let observer: IntersectionObserver | undefined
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
      shown.value = true
      observer?.disconnect()
    }
  })
  observer.observe(root.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>
<template>
  <div ref="root">
    <ui-transition
      :name="props.name"
      :appear="false"
    >
      <div v-show="shown"><slot /></div>
    </ui-transition>
  </div>
</template>
