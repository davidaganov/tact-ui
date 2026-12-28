<script setup lang="ts">
import { ChevronDown } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import TactSkeletonLine from "../../skeleton/TactSkeletonLine.vue"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"
import TactSpinner from "../../ui/TactSpinner.vue"
import TactSearchField from "../filter/TactSearchField.vue"

const props = withDefaults(
  defineProps<{
    label: string
    count: number
    loading?: boolean
    filterPlaceholder?: string
    hiddenCount?: number
    showMoreLabel?: string
    showFilter?: boolean
  }>(),
  {
    loading: false,
    filterPlaceholder: undefined,
    hiddenCount: 0,
    showMoreLabel: undefined,
    showFilter: true
  }
)

const { messages } = useUiKitConfig()

const open = defineModel<boolean>("open", { default: false })
const filter = defineModel<string>("filter", { default: "" })
const showAll = defineModel<boolean>("showAll", { default: false })

const handleToggle = () => {
  open.value = !open.value
}

const handleShowMore = () => {
  showAll.value = true
}
</script>

<template>
  <div class="flex flex-col">
    <button
      type="button"
      class="text-fg-500 duration-fast hover:bg-surface-100 hover:text-fg focus-visible:ring-primary inline-flex h-10 w-full cursor-pointer items-center gap-2 rounded-md px-4 text-sm font-semibold transition-all focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
      :aria-expanded="open"
      @click="handleToggle"
    >
      <tact-icon
        class="text-fg-400 shrink-0 transition-transform duration-200"
        :icon="ChevronDown"
        :size="14"
        :class="open ? 'rotate-0' : '-rotate-90'"
      />

      <span class="flex-1 truncate text-start">{{ props.label }}</span>

      <span
        class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-(--ui-badge-radius) px-1.5 text-[11px] leading-none font-semibold transition-colors"
        :class="open ? 'bg-primary text-(--ui-primary-on)' : 'bg-primary-100 text-fg-700'"
      >
        <tact-spinner
          v-if="props.loading && props.count === 0"
          class="border-[1.5px]"
          :size="11"
          :class="open ? 'border-white/30 border-t-white' : 'border-primary/30 border-t-primary'"
        />
        <template v-else>
          {{ props.count }}
        </template>
      </span>
    </button>

    <div
      class="sidebar-collapse mt-0.5"
      :class="{ 'sidebar-collapse--open': open }"
      :inert="!open"
    >
      <div class="sidebar-collapse__inner">
        <div class="flex flex-col gap-0.5 pt-0.5 pb-1 ps-2">
          <tact-search-field
            v-if="props.showFilter && (!props.loading || props.count > 0)"
            v-model="filter"
            class="mb-1"
            input-class="text-xs"
            :placeholder="props.filterPlaceholder ?? messages.common.filter"
          />

          <div
            v-if="props.loading && props.count === 0"
            class="flex flex-col gap-1.5 py-1 pe-2"
          >
            <tact-skeleton-line
              v-for="s in 3"
              :key="s"
              class="h-(--ui-control-h-xs) w-full rounded-(--ui-button-radius)"
            />
          </div>

          <slot v-else />

          <tact-button
            v-if="props.hiddenCount > 0 && !showAll"
            type="button"
            size="xs"
            variant="ghost"
            class="text-fg-500 mt-0.5 w-full justify-start"
            @click="handleShowMore"
          >
            {{ props.showMoreLabel ?? messages.common.showMore }} ({{ props.hiddenCount }})
          </tact-button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sidebar-collapse {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 220ms ease;
}

.sidebar-collapse--open {
  grid-template-rows: 1fr;
}

.sidebar-collapse__inner {
  min-height: 0;
  overflow: hidden;
}
</style>
