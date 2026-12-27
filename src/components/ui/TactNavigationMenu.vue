<script setup lang="ts">
import {
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuRoot,
  NavigationMenuTrigger
} from "reka-ui"
import { ChevronDown } from "@lucide/vue"

const props = defineProps<{
  label: string
  groups: readonly { label: string; links: { label: string; href: string }[] }[]
}>()
</script>
<template>
  <navigation-menu-root
    :aria-label="props.label"
    class="relative min-w-0"
  >
    <navigation-menu-list class="flex flex-wrap items-center gap-1">
      <navigation-menu-item
        v-for="group in props.groups"
        :key="group.label"
        class="relative"
      >
        <navigation-menu-trigger
          class="group inline-flex h-(--ui-control-h-sm) cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-(--ui-button-radius) px-(--ui-control-px-sm) text-sm font-medium text-fg-700 transition-colors hover:bg-surface-100 hover:text-fg data-[state=open]:bg-surface-100 data-[state=open]:text-fg focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none"
        >
          <span>{{ group.label }}</span>
          <chevron-down
            aria-hidden="true"
            :size="14"
            class="text-fg-500 shrink-0 transition-transform duration-150 group-data-[state=open]:rotate-180"
          />
        </navigation-menu-trigger>
        <navigation-menu-content
          class="border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 absolute start-0 top-full z-(--ui-z-popover) mt-1.5 min-w-52 max-w-[calc(100vw-2rem)] space-y-0.5 rounded-(--ui-dropdown-radius) border p-1.5 duration-150"
        >
          <navigation-menu-link
            v-for="link in group.links"
            :key="link.href"
            :href="link.href"
            class="flex min-h-(--ui-control-h-sm) items-center whitespace-nowrap rounded-[max(0px,calc(var(--ui-dropdown-radius)-6px))] px-2.5 text-sm font-medium text-fg-700 transition-colors hover:bg-surface-100 hover:text-fg focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none"
          >
            {{ link.label }}
          </navigation-menu-link>
        </navigation-menu-content>
      </navigation-menu-item>
    </navigation-menu-list>
  </navigation-menu-root>
</template>
