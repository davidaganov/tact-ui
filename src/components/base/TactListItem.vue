<script setup lang="ts">
import { computed, type HTMLAttributes, useSlots } from "vue"
import { ChevronRight } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import TactIcon from "../ui/TactIcon.vue"
import TactSpinner from "../ui/TactSpinner.vue"

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"ListItem">
    title?: string
    description?: string
    interactive?: boolean
    chevron?: boolean
    disabled?: boolean
    loading?: boolean
    danger?: boolean
    to?: string
    href?: string
    class?: HTMLAttributes["class"]
  }>(),
  {
    ui: undefined,
    title: undefined,
    description: undefined,
    interactive: false,
    chevron: false,
    disabled: false,
    loading: false,
    danger: false,
    to: undefined,
    href: undefined,
    class: undefined
  }
)

const emit = defineEmits<{
  click: [event: MouseEvent]
}>()

const slots = useSlots()
const { linkComponent } = useUiKitConfig()
const part = useUiParts("ListItem", props)

const isInteractive = computed(
  () => props.interactive || props.chevron || Boolean(props.to) || Boolean(props.href)
)
const isBlocked = computed(() => props.disabled || props.loading)

const isLink = computed(() => Boolean(props.to) || Boolean(props.href))

// A blocked link has no address. Otherwise the browser or the router would still open it: with the
// mouse, with Enter or from the context menu.
const mainTag = computed(() => {
  if (!isInteractive.value) return "div"
  if (!isLink.value) return "button"
  return props.to && !isBlocked.value ? linkComponent.value : "a"
})

const mainBindings = computed(() => {
  if (!isInteractive.value) return {}
  if (!isLink.value) return { type: "button", disabled: isBlocked.value }
  if (isBlocked.value) return { role: "link", "aria-disabled": true }
  return mainTag.value === "a" ? { href: props.to ?? props.href } : { to: props.to }
})

const hasTrailing = computed(() => Boolean(slots.trailing))

const handleClick = (event: MouseEvent) => {
  if (!isInteractive.value || isBlocked.value) return
  emit("click", event)
}
</script>

<template>
  <div
    :class="
      cn(
        'flex min-h-(--ui-control-h-lg) min-w-0 items-center gap-2 px-3 py-2 transition-colors',
        isInteractive && !isBlocked && 'focus-within:bg-surface-hover hover:bg-surface-hover',
        isBlocked && 'opacity-50',
        part('root'),
        props.class
      )
    "
  >
    <component
      :is="mainTag"
      v-bind="mainBindings"
      :class="
        cn(
          'flex min-w-0 flex-1 items-center gap-3 text-start outline-none',
          isInteractive &&
            'focus-visible:ring-primary cursor-pointer rounded-(--ui-radius-sm) focus-visible:ring-2 focus-visible:ring-inset focus-visible:outline-none',
          isBlocked && 'cursor-not-allowed',
          part('main')
        )
      "
      @click="handleClick"
    >
      <span
        v-if="$slots.leading"
        :class="part('leading', 'flex shrink-0 items-center')"
      >
        <slot name="leading" />
      </span>

      <span :class="part('body', 'min-w-0 flex-1')">
        <slot>
          <span
            v-if="props.title"
            :class="
              cn(
                'block truncate text-sm font-semibold',
                props.danger ? 'text-danger-ink' : 'text-fg',
                part('title')
              )
            "
          >
            {{ props.title }}
          </span>
          <span
            v-if="props.description"
            :class="part('description', 'text-fg-500 block truncate text-xs')"
          >
            {{ props.description }}
          </span>
        </slot>
      </span>

      <tact-spinner
        v-if="props.loading"
        :size="16"
      />
      <tact-icon
        v-else-if="props.chevron && !hasTrailing"
        class="text-fg-400 shrink-0 rtl:rotate-180"
        :icon="ChevronRight"
        :size="16"
      />
    </component>

    <div
      v-if="hasTrailing"
      :class="part('trailing', 'flex shrink-0 items-center gap-1.5')"
    >
      <slot name="trailing" />
    </div>
  </div>
</template>
