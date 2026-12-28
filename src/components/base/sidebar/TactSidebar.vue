<script setup lang="ts">
import TactScrollBlock from "../../ui/TactScrollBlock.vue"

const props = withDefaults(
  defineProps<{
    open?: boolean
    widthClass?: string
    topOffsetClass?: string
    testId?: string
  }>(),
  {
    open: false,
    widthClass: "w-62",
    topOffsetClass: "top-16 h-[calc(100vh-64px)]",
    testId: undefined
  }
)

const emit = defineEmits<{
  (e: "close"): void
}>()

const handleClose = () => {
  emit("close")
}
</script>

<template>
  <div>
    <transition name="ui-sidebar-fade">
      <div
        v-if="props.open"
        class="fixed inset-0 z-20 bg-black/30 lg:hidden"
        @click="handleClose"
      />
    </transition>

    <aside
      class="border-border-200 bg-surface fixed start-0 z-30 flex flex-col border-e transition-[translate,visibility]"
      :class="[
        props.widthClass,
        props.topOffsetClass,
        props.open
          ? 'translate-x-0'
          : 'invisible max-lg:-translate-x-full max-lg:rtl:translate-x-full lg:visible'
      ]"
      :data-testid="props.testId"
    >
      <div
        v-if="$slots.header"
        class="border-border-200 shrink-0 border-b px-4 py-3"
      >
        <slot name="header" />
      </div>

      <tact-scroll-block
        class="min-h-0 flex-1"
        type="hover"
      >
        <nav class="flex flex-col gap-0.5 px-2 pe-3 pt-4 pb-2">
          <slot />
        </nav>
      </tact-scroll-block>

      <div
        v-if="$slots.footer"
        class="border-border-200 shrink-0 border-t"
      >
        <slot name="footer" />
      </div>
    </aside>
  </div>
</template>

<style scoped>
.ui-sidebar-fade-enter-active,
.ui-sidebar-fade-leave-active {
  transition: opacity 180ms ease;
}

.ui-sidebar-fade-enter-from,
.ui-sidebar-fade-leave-to {
  opacity: 0;
}
</style>
