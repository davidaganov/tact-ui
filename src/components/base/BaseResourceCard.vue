<script setup lang="ts">
import { type Component, computed } from "vue"
import { ChevronRight } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import type { ButtonRouteLocation } from "../../types"
import UiIcon from "../ui/UiIcon.vue"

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

const hasRoute = computed(() => {
  if (!props.to) return false
  return typeof props.to === "string" ? props.to.length > 0 : true
})

const rootTag = computed(() => {
  if (hasRoute.value) return linkComponent.value
  return "div"
})

const isInteractive = computed(() => props.clickable || hasRoute.value)

const rootLinkAttrs = computed(() => {
  if (!hasRoute.value) {
    return props.clickable ? { role: "button", tabindex: 0 } : {}
  }

  if (rootTag.value === "a") {
    return {
      href: typeof props.to === "string" ? props.to : undefined
    }
  }

  return { to: props.to }
})

const handleClick = (event: MouseEvent) => {
  if (isInteractive.value) {
    emit("click", event)
  }
}

// Links work on their own, only the `role="button"` card needs help from the keyboard
const handleKeyActivate = (event: KeyboardEvent) => {
  if (props.clickable && !hasRoute.value && event.currentTarget instanceof HTMLElement) {
    event.preventDefault()
    event.currentTarget.click()
  }
}
</script>

<template>
  <component
    v-bind="rootLinkAttrs"
    :is="rootTag"
    class="group border-border-200 bg-surface shadow-1 hover:border-border-300 hover:shadow-2 flex h-full flex-col gap-2.5 rounded-xl border p-4 transition-all duration-150"
    :class="{
      'focus-visible:ring-primary cursor-pointer focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none':
        isInteractive
    }"
    :data-testid="props.dataTestid"
    @click="handleClick"
    @keydown.enter.self="handleKeyActivate"
    @keydown.space.self="handleKeyActivate"
  >
    <div class="flex items-center gap-2.5">
      <div
        v-if="props.icon || $slots.icon"
        class="flex size-7 shrink-0 items-center justify-center rounded-md"
        :class="props.iconBg"
      >
        <slot name="icon">
          <ui-icon
            v-if="props.icon"
            :class="props.iconColor"
            :icon="props.icon"
            :size="props.iconSize"
          />
        </slot>
      </div>

      <div class="min-w-0 flex-1">
        <slot name="title">
          <h3
            class="text-body-md text-fg truncate font-semibold"
            :class="{ 'group-hover:text-primary-500': isInteractive }"
          >
            {{ props.title }}
          </h3>
        </slot>
      </div>

      <div
        v-if="$slots.headerRight || hasRoute"
        class="shrink-0"
      >
        <slot name="headerRight">
          <ui-icon
            v-if="hasRoute"
            class="text-fg-300 group-hover:text-primary-500 transition-transform group-hover:translate-x-0.5"
            :icon="ChevronRight"
            :size="16"
          />
        </slot>
      </div>
    </div>

    <slot name="key">
      <div
        v-if="props.keyLabel"
        class="text-primary-500 truncate font-mono text-xs"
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
  </component>
</template>
