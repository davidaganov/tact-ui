<script setup lang="ts">
import { Search } from "@lucide/vue"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import TactInput from "../ui/TactInput.vue"

const props = defineProps<{ ui?: UiParts<"DataToolbar">; placeholder: string }>()
const query = defineModel<string>({ required: true })
const part = useUiParts("DataToolbar", props)
</script>
<template>
  <div :class="part('root', 'flex flex-wrap items-center justify-between gap-3')">
    <slot name="leading" />
    <tact-input
      v-model="query"
      :class="part('search', 'min-w-0 flex-1 basis-40')"
      :aria-label="props.placeholder"
      :placeholder="props.placeholder"
      :leading-icon="Search"
    />
    <div
      v-if="$slots.default"
      :class="part('actions', 'flex flex-wrap items-center gap-2')"
    >
      <slot />
    </div>
  </div>
</template>
