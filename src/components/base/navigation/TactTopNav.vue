<script setup lang="ts">
import { ref } from "vue"
import { Check, ChevronDown } from "@lucide/vue"
import TactIcon from "../../ui/TactIcon.vue"
import TactPopover from "../../ui/TactPopover.vue"

export interface TopNavSubItem {
  key: string
  label: string
  active?: boolean
  badge?: number | string
  dot?: boolean
}

export interface TopNavGroup {
  key: string
  label: string
  active?: boolean
  badge?: number | string
  dot?: boolean
  items: readonly TopNavSubItem[]
}

const props = withDefaults(
  defineProps<{
    groups: readonly TopNavGroup[]
    autoHide?: boolean
  }>(),
  {
    autoHide: false
  }
)

const emit = defineEmits<{
  select: [item: TopNavSubItem]
}>()

const openKey = ref<string | null>(null)

const handleSelect = (item: TopNavSubItem) => {
  openKey.value = null
  emit("select", item)
}

const handleOpenChange = (key: string, open: boolean) => {
  openKey.value = open ? key : openKey.value === key ? null : openKey.value
}
</script>

<template>
  <header
    class="border-border-200 bg-surface/90 z-(--ui-z-sticky) flex min-h-(--ui-control-h-lg) w-full shrink-0 flex-wrap items-center justify-between gap-(--ui-gap) border-b px-3 backdrop-blur-md transition-opacity duration-fast md:px-5"
    :class="props.autoHide ? 'opacity-80 hover:opacity-100 focus-within:opacity-100' : ''"
  >
    <div class="flex min-w-0 items-center gap-2">
      <slot name="leading" />
    </div>

    <nav class="hidden min-w-0 flex-wrap items-center gap-1 md:flex">
      <tact-popover
        v-for="group in props.groups"
        :key="group.key"
        :open="openKey === group.key"
        side="bottom"
        align="center"
        width="w-48"
        content-class="p-1"
        @update:open="(val) => handleOpenChange(group.key, val)"
      >
        <template #trigger>
          <button
            type="button"
            class="hover:bg-surface-hover focus-visible:ring-primary inline-flex h-(--ui-control-h-sm) cursor-pointer items-center gap-1.5 rounded-(--ui-radius-control) px-2.5 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:outline-none"
            :class="group.active ? 'bg-surface-200 text-fg' : 'text-fg-500 hover:text-fg'"
          >
            <span>{{ group.label }}</span>
            <span
              v-if="group.badge !== undefined && group.badge !== '' && group.badge !== 0"
              class="text-warning-ink font-mono text-[11px] tabular-nums"
            >
              {{ group.badge }}
            </span>
            <span
              v-else-if="group.dot"
              class="bg-warning size-1.5 shrink-0 rounded-xs"
            />
            <tact-icon
              :icon="ChevronDown"
              :size="12"
              class="opacity-65 transition-transform duration-150"
              :class="openKey === group.key ? 'rotate-180' : ''"
            />
          </button>
        </template>

        <div class="space-y-0.5">
          <button
            v-for="item in group.items"
            :key="item.key"
            type="button"
            class="hover:bg-surface-hover flex h-(--ui-control-h-sm) w-full cursor-pointer items-center justify-between gap-2 rounded-[max(0px,calc(var(--ui-dropdown-radius)-4px))] px-2.5 text-start text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none"
            :class="item.active ? 'bg-surface-200 text-fg' : 'text-fg-700 hover:text-fg'"
            @click="() => handleSelect(item)"
          >
            <span class="truncate">{{ item.label }}</span>
            <span class="flex shrink-0 items-center gap-1.5">
              <span
                v-if="item.badge !== undefined && item.badge !== '' && item.badge !== 0"
                class="text-warning-ink font-mono text-[11px] tabular-nums"
              >
                {{ item.badge }}
              </span>
              <span
                v-else-if="item.dot"
                class="bg-warning size-1.5 shrink-0 rounded-xs"
              />
              <tact-icon
                v-if="item.active"
                :icon="Check"
                :size="13"
                class="text-primary"
              />
            </span>
          </button>
        </div>
      </tact-popover>
    </nav>

    <div class="flex shrink-0 items-center gap-1.5">
      <slot name="trailing" />
    </div>
  </header>
</template>
