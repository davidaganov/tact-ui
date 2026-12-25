<script setup lang="ts">
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"

const props = defineProps<{ ui?: UiParts<"SettingsRow">; title: string; description?: string }>()

const part = useUiParts("SettingsRow", props)
</script>
<template>
  <div :class="part('root', 'flex flex-wrap items-center justify-between gap-3')">
    <div class="min-w-0 flex-1 basis-32">
      <div :class="part('title', 'text-body-md font-semibold')">
        <slot name="title">{{ props.title }}</slot>
      </div>
      <p
        v-if="props.description"
        :class="part('description', 'text-fg-700 text-body-sm mt-1')"
      >
        {{ props.description }}
      </p>
    </div>
    <div :class="part('control', 'min-w-0')"><slot /></div>
  </div>
</template>
