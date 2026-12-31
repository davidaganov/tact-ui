<script setup lang="ts">
import { type Component, computed, type FunctionalComponent, h, useAttrs } from "vue"
import { cva } from "class-variance-authority"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { colorClasses, toneStyle } from "../../lib/appearance"
import { cn } from "../../lib/cn"
import type {
  ButtonRouteLocation,
  ButtonSize,
  ButtonType,
  ButtonVariant,
  UiColor,
  UiParts
} from "../../types"
import TactIcon from "./TactIcon.vue"
import TactTooltip from "./TactTooltip.vue"

defineOptions({ inheritAttrs: false })

const buttonVariants = cva(
  "inline-flex items-center cursor-pointer justify-center whitespace-nowrap leading-none rounded-(--ui-button-radius) border text-sm font-[number:var(--ui-button-weight,600)] transition-[color,background-color,border-color,box-shadow,filter,translate,scale] duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary disabled:pointer-events-none disabled:opacity-50 shrink-0",
  {
    variants: {
      variant: {
        // On hover the background moves away from the text color, so the label stays readable
        solid:
          "[--away:rgb(from_var(--on)_calc(255_-_r)_calc(255_-_g)_calc(255_-_b))] border-transparent bg-(--tone) text-(--on) shadow-(--ui-button-shadow) hover:bg-[color-mix(in_srgb,var(--tone)_88%,var(--hover-mix,var(--away)))] focus-visible:ring-(--on)",
        soft: "border-transparent bg-(--soft) text-(--ink) hover:bg-[color-mix(in_srgb,var(--tone)_10%,var(--soft))]",
        outline:
          "border-(--outline-border,color-mix(in_srgb,var(--tone)_40%,transparent)) bg-transparent text-(--ink) hover:bg-(--soft)",
        ghost: "border-transparent bg-transparent text-(--ink) hover:bg-(--soft)",
        link: "border-transparent bg-transparent text-(--ink) underline-offset-4 hover:underline"
      },
      size: {
        xxs: "h-(--ui-control-h-xxs) gap-1 px-1.5 text-xs",
        xs: "h-(--ui-control-h-xs) gap-1.5 px-2 text-xs",
        sm: "h-(--ui-button-height-sm) gap-1.5 px-(--ui-control-px-sm) text-xs",
        md: "h-(--ui-button-height-md) gap-2 px-(--ui-control-px-md) text-sm",
        lg: "h-(--ui-button-height-lg) gap-2 px-(--ui-control-px-lg) text-base"
      }
    },
    defaultVariants: {
      variant: "solid",
      size: "md"
    }
  }
)

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Button">
    pressed?: boolean
    type?: ButtonType
    color?: UiColor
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
    tooltipDelayDuration?: number
    ariaLabel?: string
  }>(),
  {
    ui: undefined,
    color: undefined,
    variant: undefined,
    size: undefined,
    pressed: undefined,
    type: "button",
    disabled: false,
    loading: false,
    to: undefined,
    href: undefined,
    icon: false,
    prependIcon: undefined,
    appendIcon: undefined,
    iconSize: 18,
    title: undefined,
    tooltipDelayDuration: undefined,
    ariaLabel: undefined
  }
)
const part = useUiParts("Button", props)

const emit = defineEmits<{
  (e: "update:pressed", value: boolean): void
  (e: "click", event: MouseEvent): void
}>()

const attrs = useAttrs()
const { linkComponent, components } = useUiKitConfig()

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

const resolvedVariant = computed(
  () =>
    props.variant ??
    (props.pressed === undefined
      ? (components.value.Button?.variant ?? "solid")
      : props.pressed
        ? "solid"
        : "outline")
)

const buttonClasses = computed(() => {
  return cn(
    colorClasses[props.color ?? components.value.Button?.color ?? "primary"],
    buttonVariants({
      variant: resolvedVariant.value,
      size: props.size ?? components.value.Button?.size
    }),
    isIconOnly.value && "p-0 aspect-square justify-center",
    isDisabled.value && "pointer-events-none opacity-50",
    part("root"),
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
    "aria-busy": props.loading || undefined,
    ...rest,
    ...(props.pressed !== undefined && { "aria-pressed": props.pressed }),
    class: buttonClasses.value,
    style: [toneStyle(props.color ?? components.value.Button?.color ?? "primary"), attrs.style],
    "data-ui-button": "",
    "data-ui-finish": resolvedVariant.value,
    "aria-label": props.ariaLabel ?? (isIconOnly.value ? props.title : undefined)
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

  if (props.pressed !== undefined) emit("update:pressed", !props.pressed)
  emit("click", event)
}

// The slots are passed in from the template instead of being read from `useSlots()`. A child without
// props or slots never re-renders, so it would keep the old content when the parent sends new slots.
const ButtonInner: FunctionalComponent = (_, { slots }) => [
  slots["icon-left"]
    ? slots["icon-left"]()
    : props.prependIcon
      ? h(TactIcon, { icon: props.prependIcon, size: props.iconSize, class: part("icon") })
      : null,
  iconComponent.value
    ? h(TactIcon, { icon: iconComponent.value, size: props.iconSize, class: part("icon") })
    : part("label")
      ? h("span", { class: part("label") }, slots.default?.())
      : slots.default?.(),
  slots["icon-right"]
    ? slots["icon-right"]()
    : props.appendIcon
      ? h(TactIcon, { icon: props.appendIcon, size: props.iconSize, class: part("icon") })
      : null
]
</script>

<template>
  <tact-tooltip
    v-if="props.title"
    side="top"
    :content="props.title"
    :delay-duration="props.tooltipDelayDuration"
  >
    <component
      v-bind="rootAttrs"
      :is="rootTag"
      @click="handleClick"
    >
      <button-inner>
        <template
          v-for="(_, name) in $slots"
          #[name]
        >
          <slot :name="name" />
        </template>
      </button-inner>
    </component>
  </tact-tooltip>
  <component
    v-else
    v-bind="rootAttrs"
    :is="rootTag"
    @click="handleClick"
  >
    <button-inner>
      <template
        v-for="(_, name) in $slots"
        #[name]
      >
        <slot :name="name" />
      </template>
    </button-inner>
  </component>
</template>
