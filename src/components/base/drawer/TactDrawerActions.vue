<script setup lang="ts">
import { computed } from "vue"
import type { DrawerActionLayout } from "../../../types"

const BASE_CLASSES = "drawer-actions bg-surface min-w-0"

const LAYOUT_CLASSES: Record<DrawerActionLayout, string> = {
  "narrow-end": "md:ml-auto md:pt-6 md:mt-auto md:w-min md:min-w-[163px]",
  full: "w-full md:ml-auto md:mt-6",
  grid: "drawer-actions--grid w-full gap-3",
  "full-fixed": ""
}

const props = withDefaults(
  defineProps<{
    layout?: DrawerActionLayout
    gridCols?: number
    stickyMobile?: boolean
  }>(),
  {
    layout: "narrow-end",
    gridCols: 2,
    stickyMobile: true
  }
)

const mobileBar = computed(() => {
  return props.stickyMobile
    ? "max-md:sticky max-md:bottom-0 max-md:z-10 max-md:w-full max-md:border-t max-md:border-border-200 max-md:bg-surface max-md:pt-3 max-md:pb-[max(var(--ui-cell-padding),env(safe-area-inset-bottom))]"
    : ""
})

const layoutClass = computed(() => LAYOUT_CLASSES[props.layout])

const gridStyle = computed(() => {
  return props.layout === "grid" ? { "--grid-cols": String(props.gridCols) } : undefined
})

const rootClass = computed(() => {
  if (props.layout === "full-fixed") {
    return [
      `${BASE_CLASSES} drawer-actions--fixed border-border-200 sticky bottom-0 z-10 mt-auto w-full border-t py-3 md:py-4`
    ]
  }

  return [BASE_CLASSES, layoutClass.value, mobileBar.value].filter(Boolean)
})
</script>

<template>
  <div
    :class="rootClass"
    :style="gridStyle"
  >
    <slot />
  </div>
</template>

<style scoped>
.drawer-actions--grid {
  display: grid;
  grid-template-columns: 1fr;
}

.drawer-actions--fixed :deep(button) {
  margin-left: 0;
  margin-right: 0;
  width: 100%;
}

@media (min-width: 640px) {
  .drawer-actions--grid {
    grid-template-columns: repeat(var(--grid-cols, 2), minmax(0, 1fr));
  }
}
</style>
