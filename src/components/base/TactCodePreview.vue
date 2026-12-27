<script setup lang="ts">
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = defineProps<{ ui?: UiParts<"CodePreview"> }>()
const expanded = defineModel<boolean>("expanded", { default: false })
const part = useUiParts("CodePreview", props)
</script>

<template>
  <div :class="part('root', 'group relative')">
    <div
      v-if="$slots.actions"
      :class="
        part(
          'actions',
          'absolute top-3 right-3 z-10 flex gap-2 transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100'
        )
      "
    >
      <slot
        name="actions"
        :expanded="expanded"
      />
    </div>
    <div
      :class="
        part(
          'content',
          'border-border-200 bg-surface relative min-w-0 overflow-hidden rounded-(--ui-card-radius) border p-(--ui-cell-padding)',
          !expanded && 'max-h-48'
        )
      "
    >
      <slot :expanded="expanded" />
      <div
        v-if="!expanded"
        aria-hidden="true"
        :class="
          part(
            'fade',
            'from-surface pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t to-transparent'
          )
        "
      />
    </div>
  </div>
</template>
