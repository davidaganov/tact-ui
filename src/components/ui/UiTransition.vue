<script setup lang="ts">
const props = withDefaults(
  defineProps<{ name?: "fade" | "slide-up" | "scale"; appear?: boolean }>(),
  { name: "fade", appear: true }
)
</script>
<template>
  <transition
    :name="'ui-' + props.name"
    :appear="props.appear"
  >
    <slot />
  </transition>
</template>
