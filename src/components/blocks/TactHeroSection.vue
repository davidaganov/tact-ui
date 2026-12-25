<script setup lang="ts">
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = defineProps<{ ui?: UiParts<"HeroSection">; title: string; description?: string }>()

const part = useUiParts("HeroSection", props)
</script>
<template>
  <section :class="part('root', 'flex flex-wrap items-center gap-6 p-6')">
    <div class="min-w-0 flex-1 basis-60">
      <slot name="eyebrow" />
      <h2 :class="part('title', 'text-h1 mt-2 text-balance')">{{ props.title }}</h2>
      <p
        v-if="props.description"
        :class="part('description', 'text-body-md text-fg-700 mt-3')"
      >
        {{ props.description }}
      </p>
      <div
        v-if="$slots.default"
        :class="part('actions', 'mt-5 flex flex-wrap gap-2')"
      >
        <slot />
      </div>
    </div>
    <div
      v-if="$slots.media"
      :class="part('media', 'min-w-0 flex-1 basis-56')"
    >
      <slot name="media" />
    </div>
  </section>
</template>
