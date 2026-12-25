<script setup lang="ts">
import { computed } from "vue"
import { Globe } from "@lucide/vue"
import { cn } from "../../lib/cn"
import { getLocaleFlagSrc } from "../../lib/localeFlags"
import TactIcon from "./TactIcon.vue"

const props = withDefaults(
  defineProps<{
    code?: string | number | null
    size?: "sm" | "md"
  }>(),
  {
    code: "",
    size: "md"
  }
)

const flagSrc = computed(() => getLocaleFlagSrc(props.code))

const frameClass = computed(() =>
  cn(
    "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
    props.size === "sm" ? "size-5" : "size-7",
    !flagSrc.value && "bg-surface-200 text-fg-500"
  )
)

const fallbackIconSize = computed(() => (props.size === "sm" ? 13 : 16))
</script>

<template>
  <span
    :class="frameClass"
    aria-hidden="true"
  >
    <img
      v-if="flagSrc"
      :src="flagSrc"
      alt=""
      class="size-full object-contain"
      loading="lazy"
    />
    <tact-icon
      v-else
      :icon="Globe"
      :size="fallbackIconSize"
    />
  </span>
</template>
