<script setup lang="ts">
import { computed, onMounted, ref, useTemplateRef, watch } from "vue"
import type { EntityAvatarSize } from "../../types"

const SIZE_CLASSES: Record<EntityAvatarSize, { img: string; fallback: string }> = {
  xs: { img: "size-6", fallback: "size-6 text-[10px]" },
  sm: { img: "size-8", fallback: "size-8 text-xs" },
  md: { img: "size-9", fallback: "size-9 text-xs" }
}

const props = withDefaults(
  defineProps<{
    label?: string | null
    src?: string | null
    size?: EntityAvatarSize
  }>(),
  {
    label: undefined,
    src: undefined,
    size: "md"
  }
)

const hasError = ref(false)

const initial = computed(() => {
  const trimmed = props.label?.trim()
  return trimmed ? trimmed.charAt(0).toUpperCase() : "?"
})

const sizeStyles = computed(() => SIZE_CLASSES[props.size])

const handleError = () => {
  hasError.value = true
}

// A picture in the HTML of the server may have failed before Vue began to listen
const image = useTemplateRef("image")
onMounted(() => {
  if (image.value?.complete && image.value.naturalWidth === 0) handleError()
})

watch(
  () => props.src,
  () => {
    hasError.value = false
  }
)
</script>

<template>
  <img
    v-if="props.src && !hasError"
    ref="image"
    alt=""
    class="ring-border-200 shrink-0 rounded-(--ui-avatar-radius) object-cover ring-1"
    :class="sizeStyles.img"
    :src="props.src"
    @error="handleError"
  />
  <div
    v-else
    aria-hidden="true"
    class="bg-primary-50 text-fg ring-primary-100 flex shrink-0 items-center justify-center rounded-(--ui-avatar-radius) font-bold ring-1"
    :class="sizeStyles.fallback"
  >
    {{ initial }}
  </div>
</template>
