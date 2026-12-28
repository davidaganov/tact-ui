<script setup lang="ts">
import { computed } from "vue"
import { DialogClose, DialogDescription, DialogTitle } from "reka-ui"
import { ChevronLeft, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import TactIcon from "../../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    showBack?: boolean
    fullScreen?: boolean
    isMobile: boolean
  }>(),
  {
    title: "",
    description: undefined,
    showBack: false,
    fullScreen: false
  }
)

const emit = defineEmits<{
  (e: "back"): void
  (e: "requestClose"): void
  (e: "swipeStart", event: PointerEvent): void
}>()

const { messages } = useUiKitConfig()

const toolbar = computed(() => {
  if (!props.title) return { title: "", subtitle: "" }

  const titleParts = props.title.split(/\s*•\s*/)
  const partCount = titleParts.length

  if (partCount <= 1) return { title: props.title, subtitle: "" }

  if (partCount === 2) {
    return {
      title: `${titleParts[0]} • ${titleParts[1]}`,
      subtitle: ""
    }
  }

  return {
    title: `${titleParts[0]} • ${titleParts[1]}`,
    subtitle: titleParts.slice(2).join(" • ")
  }
})

const handleHeaderBack = () => {
  if (props.showBack) {
    emit("back")
  } else {
    emit("requestClose")
  }
}

const handleRequestClose = () => {
  emit("requestClose")
}

const handleSwipeStart = (event: PointerEvent) => {
  emit("swipeStart", event)
}
</script>

<template>
  <div
    v-if="!props.fullScreen"
    class="flex cursor-grab touch-none justify-center pt-2.5 pb-1 select-none active:cursor-grabbing sm:hidden"
    @pointerdown="handleSwipeStart"
  >
    <div class="bg-border-400/50 h-1 w-10 rounded-(--ui-radius-xs)" />
  </div>

  <div
    class="border-border-200 flex items-center justify-between gap-3 border-b py-3.5 sm:py-5"
    :class="[
      props.fullScreen ? 'px-4 sm:px-6' : 'px-4 sm:px-6',
      props.fullScreen
        ? 'sm:cursor-default'
        : 'cursor-grab touch-none select-none active:cursor-grabbing sm:cursor-default sm:touch-auto sm:select-auto'
    ]"
    @pointerdown="handleSwipeStart"
  >
    <div class="flex min-w-0 items-center gap-2.5">
      <button
        v-if="props.showBack || (props.fullScreen && props.isMobile)"
        type="button"
        class="text-fg-500 hover:bg-surface-hover hover:text-fg focus-visible:ring-primary -ms-1.5 flex h-(--ui-control-h-sm) w-(--ui-control-h-sm) shrink-0 cursor-pointer items-center justify-center rounded-(--ui-radius-xs) transition-colors focus-visible:ring-2 focus-visible:outline-none"
        :aria-label="props.showBack ? messages.common.back : messages.common.close"
        @click="handleHeaderBack"
      >
        <tact-icon
          class="rtl:rotate-180"
          :icon="ChevronLeft"
          :size="20"
        />
      </button>
      <div class="min-w-0">
        <dialog-title
          v-if="props.title"
          class="text-h4 text-fg truncate font-bold"
        >
          {{ toolbar.title }}
        </dialog-title>
        <dialog-title
          v-else
          class="sr-only"
        >
          {{ messages.common.panel }}
        </dialog-title>
        <p
          v-if="toolbar.subtitle"
          class="text-fg-500 text-xs font-normal sm:text-sm"
        >
          {{ toolbar.subtitle }}
        </p>
        <dialog-description
          v-if="props.description"
          class="text-body-md text-fg-500"
        >
          {{ props.description }}
        </dialog-description>
      </div>
    </div>

    <div class="flex shrink-0 items-center gap-1">
      <slot name="actions" />
      <dialog-close
        v-if="!(props.fullScreen && props.isMobile)"
        class="bg-surface-100 text-fg-500 hover:bg-surface-200 hover:text-fg focus-visible:ring-primary flex h-(--ui-control-h-sm) w-(--ui-control-h-sm) shrink-0 cursor-pointer items-center justify-center rounded-(--ui-radius-xs) transition-colors focus-visible:ring-2 focus-visible:outline-none"
        :aria-label="messages.common.close"
        @click.prevent="handleRequestClose"
      >
        <tact-icon
          :icon="X"
          :size="16"
        />
      </dialog-close>
    </div>
  </div>
</template>
