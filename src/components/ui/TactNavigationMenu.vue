<script setup lang="ts">
import { type ComponentPublicInstance, useTemplateRef } from "vue"
import {
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuRoot,
  NavigationMenuTrigger
} from "reka-ui"
import { unrefElement, useEventListener } from "@vueuse/core"
import { ChevronDown } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { initFocusModality } from "../../lib/focusModality"
import type { ButtonRouteLocation } from "../../types"

interface NavigationLink {
  label: string
  href?: string
  /** Opens without loading the page again, with the `linkComponent` of `TactProvider` */
  to?: ButtonRouteLocation
}

const props = defineProps<{
  label: string
  groups: readonly { label: string; links: NavigationLink[] }[]
}>()

const { linkComponent } = useUiKitConfig()
const linkTag = ({ to }: NavigationLink) => (to ? linkComponent.value : "a")
const linkTarget = (link: NavigationLink) => {
  if (link.to && linkTag(link) !== "a") return { to: link.to }
  return { href: link.href ?? (typeof link.to === "string" ? link.to : undefined) }
}

const MARGIN = 16
const root = useTemplateRef<ComponentPublicInstance>("root")

// A panel starts under its button, so near the edge of the window it has to move back
const keepPanelInside = () => {
  const panel = unrefElement(root)?.querySelector<HTMLElement>(
    '[data-navigation-panel][data-state="open"]'
  )
  if (!panel?.parentElement) return
  const { clientWidth } = document.documentElement
  const { left, right } = panel.parentElement.getBoundingClientRect()
  const start = getComputedStyle(panel).direction === "rtl" ? clientWidth - right : left
  const beyond = start + panel.offsetWidth + MARGIN - clientWidth
  panel.style.marginInlineStart = `${Math.min(0, -beyond)}px`
}
const handleChange = () => {
  initFocusModality()
  // Reka UI adds the panel only a few ticks after the event
  requestAnimationFrame(keepPanelInside)
}
useEventListener("resize", keepPanelInside)
</script>
<template>
  <navigation-menu-root
    ref="root"
    :aria-label="props.label"
    class="relative min-w-0"
    @update:model-value="handleChange"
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
          data-navigation-panel
          class="border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 absolute start-0 top-full z-(--ui-z-popover) mt-1.5 min-w-52 max-w-[calc(100vw-2rem)] space-y-0.5 rounded-(--ui-dropdown-radius) border p-1.5 duration-150"
        >
          <navigation-menu-link
            v-for="link in group.links"
            :key="link.label"
            as-child
          >
            <component
              :is="linkTag(link)"
              v-bind="linkTarget(link)"
              class="flex min-h-(--ui-control-h-sm) items-center whitespace-nowrap rounded-[max(0px,calc(var(--ui-dropdown-radius)-6px))] px-2.5 text-sm font-medium text-fg-700 transition-colors hover:bg-surface-100 hover:text-fg focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset focus-visible:outline-none"
            >
              {{ link.label }}
            </component>
          </navigation-menu-link>
        </navigation-menu-content>
      </navigation-menu-item>
    </navigation-menu-list>
  </navigation-menu-root>
</template>
