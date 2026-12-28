<script setup lang="ts">
import { type Component, computed } from "vue"
import { ChevronDown } from "@lucide/vue"
import TactIcon from "../ui/TactIcon.vue"
import TactTabStrip from "../ui/TactTabStrip.vue"
import TactActionSheet, { type ActionSheetItem } from "./dialog/TactActionSheet.vue"

export interface PageHeaderTab {
  value: string
  label: string
  icon?: Component
  badge?: number | string
  dot?: boolean
}

const props = withDefaults(
  defineProps<{
    title: string
    subtitle?: string
    tabs?: readonly PageHeaderTab[]
    activeTab?: string
    mobileMode?: "segmented" | "sheet"
  }>(),
  {
    subtitle: undefined,
    tabs: undefined,
    activeTab: undefined,
    mobileMode: undefined
  }
)

const sheetOpen = defineModel<boolean>("sheetOpen", { default: false })

const emit = defineEmits<{
  selectTab: [value: string]
}>()

const effectiveMobileMode = computed<"segmented" | "sheet">(() => {
  if (props.mobileMode) return props.mobileMode
  return (props.tabs?.length ?? 0) > 2 ? "sheet" : "segmented"
})

const currentTab = computed(
  () => props.tabs?.find((item) => item.value === props.activeTab) ?? props.tabs?.[0] ?? null
)

const tabStripOptions = computed(() =>
  (props.tabs ?? []).map((item) => ({
    value: item.value,
    label: item.label,
    badge: item.badge && item.badge !== 0 ? item.badge : undefined,
    dot: item.dot
  }))
)

const sheetItems = computed<ActionSheetItem[]>(() =>
  (props.tabs ?? []).map((item) => ({
    value: item.value,
    label: item.label,
    icon: item.icon,
    badge: item.badge,
    active: item.value === props.activeTab
  }))
)

const handleSelectTab = (value: string) => {
  emit("selectTab", value)
}
</script>

<template>
  <!-- The columns of a grid share the free width evenly: the tabs scroll and the title wraps, but only
  when there is no other way. In a flex row one of them would take it all. -->
  <div
    class="grid grid-cols-1 gap-3 sm:auto-cols-auto sm:grid-flow-col sm:grid-cols-none sm:items-center sm:justify-between"
  >
    <div class="min-w-0 max-w-3xl">
      <div
        v-if="$slots.leading"
        class="mb-2"
      >
        <slot name="leading" />
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <h1 class="font-display text-h2 text-fg font-bold tracking-tight wrap-anywhere">
          {{ props.title }}
        </h1>

        <button
          v-if="props.tabs?.length && effectiveMobileMode === 'sheet' && currentTab"
          type="button"
          class="border-border-200 bg-surface-100 text-fg hover:bg-surface-hover inline-flex h-(--ui-control-h-xs) cursor-pointer items-center gap-1.5 rounded-sm border px-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none md:hidden"
          :aria-expanded="sheetOpen"
          @click="sheetOpen = true"
        >
          <span>{{ currentTab.label }}</span>
          <span
            v-if="currentTab.badge && currentTab.badge !== 0"
            class="text-danger-ink font-mono text-[11px] tabular-nums"
          >
            {{ currentTab.badge }}
          </span>
          <tact-icon
            :icon="ChevronDown"
            :size="14"
            class="text-fg-500"
          />
        </button>
      </div>

      <p
        v-if="props.subtitle"
        class="text-body-md text-fg-500 mt-1"
      >
        {{ props.subtitle }}
      </p>
    </div>

    <div
      v-if="props.tabs?.length && effectiveMobileMode === 'segmented'"
      class="min-w-0 md:hidden"
    >
      <tact-tab-strip
        full-width
        variant="segmented"
        rounded="sm"
        size="sm"
        :model-value="props.activeTab ?? ''"
        :options="tabStripOptions"
        @update:model-value="handleSelectTab"
      />
    </div>

    <div
      v-if="props.tabs?.length"
      class="hidden min-w-0 md:flex md:items-center"
    >
      <tact-tab-strip
        variant="segmented"
        rounded="full"
        size="sm"
        :model-value="props.activeTab ?? ''"
        :options="tabStripOptions"
        @update:model-value="handleSelectTab"
      />
    </div>

    <div
      v-if="$slots.actions"
      class="flex flex-wrap items-center gap-2"
    >
      <slot name="actions" />
    </div>

    <tact-action-sheet
      v-if="props.tabs?.length && effectiveMobileMode === 'sheet'"
      v-model="sheetOpen"
      :title="props.title"
      :items="sheetItems"
      @select="handleSelectTab"
    />
  </div>
</template>
