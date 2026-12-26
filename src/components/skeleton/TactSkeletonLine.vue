<script setup lang="ts">
import { computed, useAttrs } from "vue"
import { cn } from "../../lib/cn"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    class?: string
    rounded?: string
  }>(),
  {
    class: "",
    rounded: "rounded-md"
  }
)

const attrs = useAttrs()

const passthroughAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})

const mergedClass = computed(() =>
  cn(
    "skeleton-shimmer relative overflow-hidden bg-surface-200/65",
    props.rounded,
    props.class,
    typeof attrs.class === "string" ? attrs.class : undefined
  )
)
</script>

<template>
  <div
    v-bind="passthroughAttrs"
    :class="mergedClass"
  />
</template>

<style scoped>
.skeleton-shimmer::after {
  content: "";
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(
    90deg,
    transparent 0%,
    light-dark(rgb(255 255 255 / 0.55), rgb(255 255 255 / 0.045)) 50%,
    transparent 100%
  );
  animation: skeleton-shimmer-sweep 1.6s infinite ease-in-out;
}

@keyframes skeleton-shimmer-sweep {
  100% {
    transform: translateX(100%);
  }
}
</style>
