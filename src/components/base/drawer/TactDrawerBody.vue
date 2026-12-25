<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    as?: keyof globalThis.HTMLElementTagNameMap
  }>(),
  {
    as: "div"
  }
)
</script>

<template>
  <component
    :is="props.as"
    class="flex min-w-0 flex-1 flex-col"
  >
    <slot />
  </component>
</template>
