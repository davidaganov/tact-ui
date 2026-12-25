<script setup lang="ts">
import { computed } from "vue"
import { DialogClose, DialogDescription, DialogTitle } from "reka-ui"
import { ChevronLeft, X } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import UiIcon from "../../ui/UiIcon.vue"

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
  (e: "swipeStart", event: TouchEvent): void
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

const handleSwipeStart = (event: TouchEvent) => {
  emit("swipeStart", event)
}
</script>

<template>
  <div
    v-if="!props.fullScreen"
    class="flex cursor-grab justify-center py-2 active:cursor-grabbing sm:hidden"
    @touchstart="handleSwipeStart"
  >
    <div class="h-1 w-10 rounded-full bg-gray-300" />
  </div>

  <div
    class="border-border-200 flex items-center justify-between gap-3 border-b py-4 sm:py-5"
    :class="[
      props.fullScreen ? 'px-4 sm:px-6' : 'px-6',
      props.fullScreen
        ? 'sm:cursor-default'
        : 'cursor-grab active:cursor-grabbing sm:cursor-default'
    ]"
    @touchstart="handleSwipeStart"
  >
    <div class="flex min-w-0 items-center gap-2.5">
      <button
        v-if="props.showBack || (props.fullScreen && props.isMobile)"
        type="button"
        class="text-fg-500 hover:bg-primary-100 hover:text-fg -mt-0.5 -ml-2 flex size-9 shrink-0 items-center justify-center rounded-sm transition-colors"
        :aria-label="props.showBack ? messages.common.back : messages.common.close"
        @click="handleHeaderBack"
      >
        <ui-icon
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
          {{ toolbar.title || "Drawer" }}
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
        <dialog-description
          v-else
          class="sr-only"
        >
          Drawer content
        </dialog-description>
      </div>
    </div>

    <dialog-close
      v-if="!(props.fullScreen && props.isMobile)"
      class="bg-primary-200 text-primary-500 hover:bg-primary-200/80 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-sm transition-colors"
      :aria-label="messages.common.close"
      @click.prevent="handleRequestClose"
    >
      <ui-icon
        :icon="X"
        :size="18"
      />
    </dialog-close>
  </div>
</template>
