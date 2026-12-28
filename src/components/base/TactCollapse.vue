<script setup lang="ts">
import { computed, useId } from "vue"
import { ChevronDown } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { UiParts } from "../../types"
import TactIcon from "../ui/TactIcon.vue"

const open = defineModel<boolean>({ default: false })

const props = withDefaults(
  defineProps<{
    summary: string
    ui?: UiParts<"Collapse">
    variant?: "outlined" | "plain"
    muted?: boolean
  }>(),
  {
    ui: undefined,
    variant: undefined,
    muted: undefined
  }
)

const part = useUiParts("Collapse", props)
const { components } = useUiKitConfig()
const plain = computed(() => (props.variant ?? components.value.Collapse?.variant) === "plain")
const muted = computed(() => props.muted ?? components.value.Collapse?.muted ?? false)
const contentId = useId()

const toggle = () => {
  open.value = !open.value
}
</script>

<template>
  <div
    :class="
      part(
        'root',
        !plain && 'rounded-lg',
        muted ? 'bg-surface-100' : !plain && 'border-border-200 border'
      )
    "
  >
    <button
      type="button"
      :class="
        part(
          'trigger',
          'text-body-sm duration-fast hover:bg-surface-100/80 flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-start transition-colors',
          muted ? 'text-fg-500' : 'text-fg font-medium'
        )
      "
      :aria-expanded="open"
      :aria-controls="contentId"
      @click="toggle"
    >
      <span>{{ props.summary }}</span>
      <tact-icon
        :icon="ChevronDown"
        :size="14"
        :class="
          part(
            'icon',
            'text-fg-400 shrink-0 motion-safe:transition-transform duration-fast',
            open ? 'rotate-0' : '-rotate-90'
          )
        "
      />
    </button>

    <div
      :id="contentId"
      class="base-collapse"
      :class="{ 'base-collapse--open': open }"
      :inert="!open"
    >
      <div class="base-collapse__inner">
        <div :class="part('content', 'p-3', !plain && 'border-border-200 border-t')">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.base-collapse {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 220ms ease;
}

.base-collapse--open {
  grid-template-rows: 1fr;
}

.base-collapse__inner {
  min-height: 0;
  overflow: hidden;
}
</style>
