<script setup lang="ts">
import { type Component, onBeforeUnmount, ref, useTemplateRef, watch } from "vue"
import { useResizeObserver } from "@vueuse/core"
import { useLiquidGlass } from "../../../composables/useLiquidGlass"
import TactIcon from "../../ui/TactIcon.vue"

export interface MobileTabBarItem {
  key: string
  label: string
  icon: Component
  active: boolean
  badge?: number | string
  dot?: boolean
}

const props = defineProps<{
  items: readonly MobileTabBarItem[]
}>()

const emit = defineEmits<{
  select: [item: MobileTabBarItem]
}>()

const bar = useTemplateRef<HTMLElement>("bar")
const lens = useTemplateRef<HTMLElement>("lens")
const bounds = ref<{ left: string; width: string }>()
const { glassStyle } = useLiquidGlass(lens, { mode: "indicator", magnify: true })
const measure = () => {
  const tab = bar.value?.querySelector<HTMLElement>("[aria-current=page]")
  bounds.value = tab ? { left: tab.offsetLeft + "px", width: tab.offsetWidth + "px" } : undefined
}
watch(() => props.items.map((item) => item.active), measure, { flush: "post" })
let frame = 0
useResizeObserver(bar, () => {
  if (frame) return
  frame = requestAnimationFrame(() => {
    frame = 0
    measure()
  })
})
onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
})

const handleSelect = (item: MobileTabBarItem) => {
  emit("select", item)
}
</script>

<template>
  <nav
    data-ui-mobile-nav
    class="border-border-200 bg-surface/95 z-(--ui-z-sticky) w-full shrink-0 border-t pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
  >
    <div
      ref="bar"
      class="relative flex min-h-(--ui-control-h-lg) items-stretch justify-around gap-1 p-1.5"
    >
      <span
        v-if="bounds"
        ref="lens"
        aria-hidden="true"
        class="ui-mobile-lens pointer-events-none absolute hidden"
        :style="[bounds, glassStyle]"
      />
      <button
        v-for="item in props.items"
        :key="item.key"
        type="button"
        class="relative flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-(--ui-button-radius) px-2 py-1.5 text-[11px] font-medium transition-colors hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none"
        :class="item.active ? 'bg-primary-50 text-fg font-semibold' : 'text-fg-500 hover:text-fg'"
        :aria-current="item.active ? 'page' : undefined"
        @click="() => handleSelect(item)"
      >
        <span
          class="relative inline-flex items-center justify-center"
          :class="item.active ? 'text-primary-500' : ''"
        >
          <tact-icon
            :icon="item.icon"
            :size="18"
            :stroke-width="item.active ? 2 : 1.6"
          />
          <span
            v-if="item.dot || (item.badge !== undefined && item.badge !== '' && item.badge !== 0)"
            class="bg-warning ring-surface absolute -top-0.5 -end-1 size-1.5 rounded-full ring-2"
          />
        </span>
        <span class="block max-w-full truncate">{{ item.label }}</span>
      </button>

      <slot name="trailing" />
    </div>
  </nav>
</template>
