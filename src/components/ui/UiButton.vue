<script setup lang="ts">
import { type Component, computed, h, useAttrs, useSlots } from "vue"
import { cva } from "class-variance-authority"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { cn } from "../../lib/cn"
import type { ButtonRouteLocation, ButtonSize, ButtonType, ButtonVariant } from "../../types"
import UiIcon from "./UiIcon.vue"
import UiTooltip from "./UiTooltip.vue"

defineOptions({ inheritAttrs: false })

const buttonVariants = cva(
  "inline-flex items-center cursor-pointer justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-all duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-white shadow-1 hover:brightness-90 hover:shadow-2",
        secondary:
          "bg-primary-50 text-primary-500 font-semibold hover:bg-primary-100 justify-start",
        outline:
          "border border-border-300 bg-surface text-fg hover:border-primary-300 hover:bg-primary-50 hover:text-primary-500",
        ghost: "bg-transparent text-fg-500 hover:bg-surface-100 hover:text-fg",
        danger: "bg-danger text-white shadow-1 hover:bg-danger-dark hover:shadow-2",
        "danger-ghost": "bg-transparent text-danger hover:bg-danger-light",
        "danger-outline": "border border-danger/40 bg-surface text-danger hover:bg-danger-light"
      },
      size: {
        xxs: "h-5 px-2 text-xs rounded-xs",
        xs: "h-7 px-2 text-xs rounded-sm",
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base"
      }
    },
    defaultVariants: {
      variant: "primary",
      size: "md"
    }
  }
)

const props = withDefaults(
  defineProps<{
    type?: ButtonType
    variant?: ButtonVariant
    size?: ButtonSize
    disabled?: boolean
    loading?: boolean
    to?: ButtonRouteLocation
    href?: string
    icon?: boolean | Component
    prependIcon?: Component
    appendIcon?: Component
    iconSize?: number
    title?: string
    ariaLabel?: string
  }>(),
  {
    type: "button",
    variant: "primary",
    size: "md",
    disabled: false,
    loading: false,
    to: undefined,
    href: undefined,
    icon: false,
    prependIcon: undefined,
    appendIcon: undefined,
    iconSize: 18,
    title: undefined,
    ariaLabel: undefined
  }
)

const emit = defineEmits<{
  (e: "click", event: MouseEvent): void
}>()

const attrs = useAttrs()
const slots = useSlots()
const { linkComponent } = useUiKitConfig()

const isIconOnly = computed(() => !!props.icon)

const iconComponent = computed<Component | null>(() => {
  if (typeof props.icon === "object" && props.icon !== null) {
    return props.icon
  }
  if (typeof props.icon === "function") {
    return props.icon
  }
  return null
})

const isDisabled = computed(() => props.disabled || props.loading)

const buttonClasses = computed(() => {
  return cn(
    buttonVariants({ variant: props.variant, size: props.size }),
    isIconOnly.value && "p-0 aspect-square justify-center",
    isDisabled.value && "pointer-events-none opacity-50",
    typeof attrs.class === "string" ? attrs.class : undefined
  )
})

const rootTag = computed(() => {
  if (props.to) return linkComponent.value
  if (props.href) return "a"
  return "button"
})

const rootAttrs = computed(() => {
  const { class: _class, ...rest } = attrs

  const elementAttrs: Record<string, unknown> = {
    ...rest,
    class: buttonClasses.value,
    "aria-label": props.ariaLabel
  }

  if (props.to) {
    if (rootTag.value === "a") {
      elementAttrs.href = typeof props.to === "string" ? props.to : undefined
    } else {
      elementAttrs.to = props.to
    }
    elementAttrs["aria-disabled"] = isDisabled.value || undefined
    elementAttrs.tabindex = isDisabled.value ? -1 : undefined
  } else if (props.href) {
    elementAttrs.href = props.href
    elementAttrs["aria-disabled"] = isDisabled.value || undefined
    elementAttrs.tabindex = isDisabled.value ? -1 : undefined
  } else {
    elementAttrs.type = props.type
    elementAttrs.disabled = isDisabled.value
  }

  return elementAttrs
})

const handleClick = (event: MouseEvent) => {
  if (isDisabled.value) {
    event.preventDefault()
    return
  }

  emit("click", event)
}

const ButtonInner = () => [
  slots["icon-left"]
    ? slots["icon-left"]()
    : props.prependIcon
      ? h(UiIcon, { icon: props.prependIcon, size: props.iconSize })
      : null,
  iconComponent.value
    ? h(UiIcon, { icon: iconComponent.value, size: props.iconSize })
    : slots.default?.(),
  slots["icon-right"]
    ? slots["icon-right"]()
    : props.appendIcon
      ? h(UiIcon, { icon: props.appendIcon, size: props.iconSize })
      : null
]
</script>

<template>
  <ui-tooltip
    v-if="props.title"
    side="top"
    :content="props.title"
  >
    <component
      v-bind="rootAttrs"
      :is="rootTag"
      @click="handleClick"
    >
      <button-inner />
    </component>
  </ui-tooltip>
  <component
    v-else
    v-bind="rootAttrs"
    :is="rootTag"
    @click="handleClick"
  >
    <button-inner />
  </component>
</template>
