<script setup lang="ts">
import type { HTMLAttributes } from "vue"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"ListGroup">
    title?: string
    description?: string
    divided?: boolean
    class?: HTMLAttributes["class"]
  }>(),
  {
    ui: undefined,
    title: undefined,
    description: undefined,
    divided: true,
    class: undefined
  }
)

const part = useUiParts("ListGroup", props)
</script>

<template>
  <section :class="part('root', 'flex min-w-0 flex-col gap-1.5', props.class)">
    <h3
      v-if="props.title || $slots.title"
      :class="part('title', 'text-fg-500 px-3 text-xs font-semibold')"
    >
      <slot name="title">{{ props.title }}</slot>
    </h3>
    <div
      :class="
        cn(
          'ui-panel overflow-hidden rounded-(--ui-card-radius)',
          props.divided && 'divide-border-100 divide-y',
          part('list')
        )
      "
    >
      <slot />
    </div>
    <p
      v-if="props.description || $slots.description"
      :class="part('description', 'text-fg-500 px-3 text-xs')"
    >
      <slot name="description">{{ props.description }}</slot>
    </p>
  </section>
</template>
