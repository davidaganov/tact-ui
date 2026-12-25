<script setup lang="ts">
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = defineProps<{ ui?: UiParts<"FormSection">; title: string; description?: string }>()

const part = useUiParts("FormSection", props)
</script>
<template>
  <section :class="part('root', 'min-w-0 space-y-4')">
    <header :class="part('header', 'space-y-1')">
      <slot name="header">
        <h3 class="text-h5">{{ props.title }}</h3>
        <p
          v-if="props.description"
          class="text-body-sm text-fg-700"
        >
          {{ props.description }}
        </p>
      </slot>
    </header>
    <div :class="part('body', 'flex flex-col gap-[var(--ui-gap,12px)]')"><slot /></div>
    <footer
      v-if="$slots.footer"
      :class="part('footer', 'flex flex-wrap justify-end gap-2 border-t border-border-100 pt-4')"
    >
      <slot name="footer" />
    </footer>
  </section>
</template>
