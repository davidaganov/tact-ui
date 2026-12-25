<script setup lang="ts">
import { useUiParts } from "../../composables/useUiParts"
import type { SplitVariant, UiParts } from "../../types"

const props = withDefaults(defineProps<{ ui?: UiParts<"SplitLayout">; variant?: SplitVariant }>(), {
  ui: undefined,
  variant: "start"
})

const part = useUiParts("SplitLayout", props)
</script>
<template>
  <div :class="part('root', '@container/split bg-background text-fg')">
    <div
      :class="[
        'grid items-stretch',
        props.variant !== 'centered' && $slots.panel && '@2xl/split:grid-cols-2'
      ]"
    >
      <div
        v-if="$slots.panel && props.variant !== 'centered'"
        :class="
          part(
            'panel',
            'flex flex-col justify-center bg-primary-50 p-6',
            props.variant === 'end' && '@2xl/split:order-last'
          )
        "
      >
        <slot name="panel" />
      </div>
      <div
        :class="part('main', 'mx-auto flex w-full min-w-0 max-w-lg flex-col justify-center p-5')"
      >
        <slot />
      </div>
    </div>
  </div>
</template>
