<script setup lang="ts">
import { type Component, computed, useTemplateRef } from "vue"
import { ChevronRight } from "@lucide/vue"
import { useSpotlight } from "../../composables/useSpotlight"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import type { ButtonRouteLocation } from "../../types"
import TactIcon from "../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    title?: string
    keyLabel?: string
    description?: string
    icon?: Component | null
    iconBg?: string
    iconColor?: string
    iconSize?: number
    to?: ButtonRouteLocation
    clickable?: boolean
    spotlight?: boolean
    dataTestid?: string
  }>(),
  {
    title: "",
    keyLabel: "",
    description: "",
    icon: null,
    iconBg: "bg-primary-50",
    iconColor: "text-primary-500",
    iconSize: 14,
    to: "",
    clickable: false,
    dataTestid: undefined
  }
)

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const { linkComponent } = useUiKitConfig()

const surface = useTemplateRef<HTMLElement>("surface")
useSpotlight(
  surface,
  computed(() => !!props.spotlight)
)

const hasRoute = computed(() => {
  if (!props.to) return false
  return typeof props.to === "string" ? props.to.length > 0 : true
})

// The action is on the title and stretches over the card. Controls from the slots stay next to it
// instead of inside, because a link or a button must not contain other controls. The styles below
// put them, as well as elements with a tooltip, above the action.
const isInteractive = computed(() => props.clickable || hasRoute.value)

const actionTag = computed(() => (hasRoute.value ? linkComponent.value : "button"))

const actionAttrs = computed(() => {
  if (!hasRoute.value) return { type: "button" }
  if (actionTag.value === "a") return { href: typeof props.to === "string" ? props.to : undefined }
  return { to: props.to }
})

const handleClick = (event: MouseEvent) => {
  emit("click", event)
}
</script>

<template>
  <div
    ref="surface"
    :data-ui-spotlight="props.spotlight ? '' : undefined"
    class="resource-card group border-border-200 bg-surface shadow-(--ui-elevation-control) hover:border-border-300 relative flex h-full min-w-0 flex-col gap-(--ui-gap) rounded-(--ui-card-radius) border p-(--ui-card-padding) transition-colors duration-fast"
    :data-testid="props.dataTestid"
  >
    <div class="flex items-center gap-2.5">
      <div
        v-if="props.icon || $slots.icon"
        class="flex size-7 shrink-0 items-center justify-center rounded-md"
        :class="props.iconBg"
      >
        <slot name="icon">
          <tact-icon
            v-if="props.icon"
            :class="props.iconColor"
            :icon="props.icon"
            :size="props.iconSize"
          />
        </slot>
      </div>

      <component
        :is="$slots.title ? 'div' : 'h3'"
        class="min-w-0 flex-1"
        :class="!$slots.title && 'text-body-md text-fg font-semibold'"
      >
        <component
          v-bind="actionAttrs"
          :is="actionTag"
          v-if="isInteractive"
          class="resource-card__action focus-visible:after:ring-primary block w-full cursor-pointer truncate text-start outline-none after:absolute after:inset-0 after:rounded-(--ui-card-radius) focus-visible:after:ring-2 focus-visible:after:ring-inset"
          @click="handleClick"
        >
          <slot name="title">{{ props.title }}</slot>
        </component>
        <slot
          v-else
          name="title"
        >
          <span class="block truncate">{{ props.title }}</span>
        </slot>
      </component>

      <div
        v-if="$slots.headerRight || hasRoute"
        class="shrink-0"
      >
        <slot name="headerRight">
          <tact-icon
            v-if="hasRoute"
            class="text-fg-500 transition-colors group-hover:text-fg rtl:rotate-180"
            :icon="ChevronRight"
            :size="16"
          />
        </slot>
      </div>
    </div>

    <slot name="key">
      <div
        v-if="props.keyLabel"
        class="text-fg-700 truncate font-mono text-xs"
      >
        {{ props.keyLabel }}
      </div>
    </slot>

    <slot name="description">
      <p
        v-if="props.description"
        class="text-body-sm text-fg-500 line-clamp-2 min-h-[2.5rem]"
      >
        {{ props.description }}
      </p>
    </slot>

    <div
      v-if="$slots.meta"
      class="mt-auto flex flex-wrap items-center gap-1.5 text-[11px]"
    >
      <slot name="meta" />
    </div>

    <div
      v-if="$slots.footer"
      class="border-border-100 flex flex-wrap items-center justify-between gap-1.5 border-t pt-3"
      @click.stop
    >
      <slot name="footer" />
    </div>
  </div>
</template>

<style scoped>
@layer components {
  .resource-card
    :deep(
      :is(
        a,
        button,
        input,
        select,
        textarea,
        label,
        summary,
        [tabindex],
        [data-grace-area-trigger]
      ):not(.resource-card__action)
    ) {
    position: relative;
    z-index: 1;
  }
}
</style>
