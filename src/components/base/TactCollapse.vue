<script setup lang="ts">
import { ChevronDown } from "@lucide/vue"
import TactIcon from "../ui/TactIcon.vue"

const open = defineModel<boolean>({ default: false })

const props = withDefaults(
  defineProps<{
    summary: string
    muted?: boolean
  }>(),
  {
    muted: false
  }
)

const toggle = () => {
  open.value = !open.value
}
</script>

<template>
  <div
    class="rounded-lg"
    :class="props.muted ? 'bg-surface-100' : 'border-border-200 border'"
  >
    <button
      type="button"
      class="text-body-sm duration-fast hover:bg-surface-100/80 flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors"
      :class="props.muted ? 'text-fg-500' : 'text-fg font-medium'"
      :aria-expanded="open"
      @click="toggle"
    >
      <span>{{ props.summary }}</span>
      <tact-icon
        class="text-fg-400 shrink-0 transition-transform duration-200"
        :icon="ChevronDown"
        :size="14"
        :class="open ? 'rotate-0' : '-rotate-90'"
      />
    </button>

    <div
      class="base-collapse"
      :class="{ 'base-collapse--open': open }"
      :inert="!open"
    >
      <div class="base-collapse__inner">
        <div class="border-border-200 border-t p-3">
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
