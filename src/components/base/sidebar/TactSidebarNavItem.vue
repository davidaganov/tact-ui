<script setup lang="ts">
import { computed, ref } from "vue"
import { ChevronDown } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import type { SidebarNavChildItem, SidebarNavItem } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"
import TactSpinner from "../../ui/TactSpinner.vue"

const props = withDefaults(
  defineProps<{
    item: SidebarNavItem
    defaultExpanded?: boolean
    toggleLabel?: string
  }>(),
  {
    defaultExpanded: false,
    toggleLabel: undefined
  }
)

const emit = defineEmits<{
  (e: "select", key: string): void
}>()

const { linkComponent, messages } = useUiKitConfig()
const manuallyExpanded = ref<boolean | null>(null)

const hasChildren = computed(() => Boolean(props.item.children && props.item.children.length > 0))
const hasActiveChild = computed(() => Boolean(props.item.children?.some((child) => child.active)))
const isActive = computed(() => Boolean(props.item.active || hasActiveChild.value))
const isExpanded = computed(() => {
  if (manuallyExpanded.value !== null) return manuallyExpanded.value
  return props.defaultExpanded || isActive.value
})

const parentTag = computed(() => {
  if (props.item.to) return linkComponent.value
  if (props.item.href) return "a"
  return "button"
})

const parentAttrs = computed(() => {
  if (props.item.to) {
    if (parentTag.value === "a") {
      return { href: typeof props.item.to === "string" ? props.item.to : undefined }
    }
    return { to: props.item.to }
  }
  if (props.item.href) {
    return { href: props.item.href }
  }
  return { type: "button" }
})

const handleSelect = (key: string) => {
  emit("select", key)
}

const handleSelectChild = (child: SidebarNavChildItem) => {
  emit("select", child.key)
}

const handleToggle = (event: Event) => {
  event.preventDefault()
  event.stopPropagation()
  manuallyExpanded.value = !isExpanded.value
}
</script>

<template>
  <div class="flex flex-col">
    <div
      v-if="hasChildren"
      class="group duration-fast flex h-10 w-full items-center gap-2 rounded-md pe-1.5 ps-4 text-sm font-semibold transition-all"
      :class="
        isActive
          ? 'bg-primary-50 text-fg hover:bg-primary-100 font-semibold'
          : 'text-fg-500 hover:bg-surface-100 hover:text-fg bg-transparent'
      "
    >
      <component
        :is="parentTag"
        v-bind="parentAttrs"
        class="flex h-full min-w-0 flex-1 cursor-pointer items-center gap-2 select-none"
        :data-testid="props.item.testId"
        :aria-current="props.item.active ? 'page' : undefined"
        @click="handleSelect(props.item.key)"
      >
        <tact-icon
          v-if="props.item.icon"
          class="shrink-0"
          :icon="props.item.icon"
          :size="18"
        />

        <span class="flex-1 truncate text-start">
          {{ props.item.label }}
        </span>

        <span
          v-if="props.item.loading && !props.item.badge"
          class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-(--ui-badge-radius) px-1.5 text-[11px] leading-none font-semibold transition-colors"
          role="status"
          :class="isActive ? 'bg-primary text-(--ui-primary-on)' : 'bg-primary-100 text-fg-700'"
          :aria-label="messages.common.loading"
        >
          <tact-spinner
            class="border-[1.5px]"
            :size="11"
            :class="
              isActive ? 'border-white/30 border-t-white' : 'border-primary/30 border-t-primary'
            "
          />
        </span>
        <span
          v-else-if="props.item.badge && props.item.badge > 0"
          class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-(--ui-badge-radius) px-1.5 text-[11px] leading-none font-semibold transition-colors"
          :class="isActive ? 'bg-primary text-(--ui-primary-on)' : 'bg-primary-100 text-fg-700'"
        >
          {{ props.item.badge }}
        </span>
      </component>

      <button
        type="button"
        class="text-fg-500 hover:text-fg flex size-(--ui-control-h-xs) shrink-0 cursor-pointer items-center justify-center rounded-(--ui-button-radius) transition-colors hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none"
        :aria-label="props.toggleLabel ?? messages.common.toggleSubmenu"
        :aria-expanded="isExpanded"
        @click="handleToggle"
      >
        <tact-icon
          :icon="ChevronDown"
          :size="14"
          class="transition-transform duration-200"
          :class="isExpanded ? 'text-fg-700 rotate-180' : ''"
        />
      </button>
    </div>

    <tact-button
      v-else
      size="md"
      class="w-full justify-start"
      :to="props.item.to"
      :href="props.item.href"
      :data-testid="props.item.testId"
      :prepend-icon="props.item.icon"
      :variant="isActive ? 'soft' : 'ghost'"
      :aria-current="props.item.active ? 'page' : undefined"
      @click="handleSelect(props.item.key)"
    >
      <span class="flex-1 truncate text-start">
        {{ props.item.label }}
      </span>

      <span
        v-if="props.item.loading && !props.item.badge"
        class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-(--ui-badge-radius) px-1.5 text-[11px] leading-none font-semibold transition-colors"
        role="status"
        :class="isActive ? 'bg-primary text-(--ui-primary-on)' : 'bg-primary-100 text-fg-700'"
        :aria-label="messages.common.loading"
      >
        <tact-spinner
          class="border-[1.5px]"
          :size="11"
          :class="
            isActive ? 'border-white/30 border-t-white' : 'border-primary/30 border-t-primary'
          "
        />
      </span>
      <span
        v-else-if="props.item.badge && props.item.badge > 0"
        class="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-(--ui-badge-radius) px-1.5 text-[11px] leading-none font-semibold transition-colors"
        :class="isActive ? 'bg-primary text-(--ui-primary-on)' : 'bg-primary-100 text-fg-700'"
      >
        {{ props.item.badge }}
      </span>
    </tact-button>

    <div
      v-if="hasChildren"
      class="sidebar-collapse mt-0.5"
      :class="{ 'sidebar-collapse--open': isExpanded }"
      :inert="!isExpanded"
    >
      <div class="sidebar-collapse__inner">
        <div class="border-border-200 my-0.5 ms-5 flex flex-col gap-0.5 border-s ps-2">
          <tact-button
            v-for="child in props.item.children"
            :key="child.key"
            size="sm"
            class="w-full justify-start text-xs font-normal"
            :to="child.to"
            :href="child.href"
            :data-testid="child.testId"
            :variant="child.active ? 'soft' : 'ghost'"
            :aria-current="child.active ? 'page' : undefined"
            @click="handleSelectChild(child)"
          >
            <span class="flex-1 truncate text-start">
              {{ child.label }}
            </span>

            <span
              v-if="child.badge && child.badge > 0"
              class="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-(--ui-badge-radius) px-1 text-[10px] leading-none font-semibold transition-colors"
              :class="
                child.active ? 'bg-primary text-(--ui-primary-on)' : 'bg-primary-100 text-fg-700'
              "
            >
              {{ child.badge }}
            </span>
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
