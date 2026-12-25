<script setup lang="ts">
import { type Component, computed } from "vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import type { ButtonRouteLocation } from "../../types"

const props = withDefaults(
  defineProps<{
    src: string
    alt: string
    to?: ButtonRouteLocation
    component?: Component
    link?: boolean
    inverted?: boolean
    class?: string
    width?: number | string
    height?: number | string
  }>(),
  {
    to: undefined,
    component: undefined,
    link: true,
    inverted: false,
    class: undefined,
    width: undefined,
    height: undefined
  }
)

const { linkComponent } = useUiKitConfig()
const rootTag = computed(() =>
  props.link && props.to ? (props.component ?? linkComponent.value) : "div"
)
</script>

<template>
  <component
    :is="rootTag"
    :to="props.link && rootTag !== 'a' ? props.to : undefined"
    :href="props.link && rootTag === 'a' && typeof props.to === 'string' ? props.to : undefined"
  >
    <img
      :src="props.src"
      :alt="props.alt"
      :width="props.width"
      :height="props.height"
      :class="cn('h-8 w-auto object-contain', props.inverted && 'brightness-0 invert', props.class)"
    />
  </component>
</template>
