<script setup lang="ts">
import {
  type Component,
  type ComponentPublicInstance,
  computed,
  type HTMLAttributes,
  ref,
  useAttrs,
  useId,
  useSlots
} from "vue"
import { Primitive } from "reka-ui"
import { useAssignedProp } from "../../composables/useAssignedProp"
import { useFieldError } from "../../composables/useFieldError"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { InputSize, InputVariant, UiParts } from "../../types"
import UiIcon from "./UiIcon.vue"

defineOptions({ inheritAttrs: false })

const variants: Record<InputVariant, string> = {
  outlined: "rounded-(--ui-input-radius) border border-(--ui-input-border) bg-(--ui-input-bg)",
  filled: "rounded-(--ui-input-radius) border border-transparent bg-surface-200",
  underlined: "rounded-none border-b border-(--ui-input-border) bg-transparent",
  ghost: "rounded-(--ui-input-radius) border border-transparent bg-transparent"
}
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Input">
    as?: string | Component
    asChild?: boolean
    type?: HTMLInputElement["type"]
    id?: string
    placeholder?: string
    disabled?: boolean
    class?: HTMLAttributes["class"]
    label?: string
    error?: string
    size?: InputSize
    variant?: InputVariant
    leadingIcon?: Component
  }>(),
  {
    ui: undefined,
    variant: undefined,
    size: undefined,
    as: "input",
    type: "text",
    id: undefined,
    disabled: false,
    placeholder: undefined,
    class: undefined,
    label: undefined,
    error: undefined,
    leadingIcon: undefined
  }
)
const part = useUiParts("Input", props)

const model = defineModel<string>({ default: "" })

const { components } = useUiKitConfig()
const attrs = useAttrs()
const slots = useSlots()
const generatedId = useId()

const inputRef = ref<HTMLInputElement | ComponentPublicInstance | null>(null)

const resolvedId = computed(() => props.id ?? generatedId)
const { errorId, errorAttrs } = useFieldError(
  resolvedId,
  () => props.error,
  () => attrs["aria-describedby"]
)
const isAssigned = useAssignedProp()

// A bound `error` counts even while it is empty. Otherwise the first validation message would swap
// the template branch, recreate the field and drop the focus while the user is typing.
const isWrapped = () =>
  Boolean(props.label || props.error || props.leadingIcon || slots.trailing) || isAssigned("error")
const hasError = computed(() => Boolean(props.error))
const fieldClasses = computed(() =>
  cn(
    variants[props.variant ?? components.value.Input?.variant ?? "outlined"],
    (props.size ?? components.value.Input?.size) === "sm"
      ? "h-(--ui-input-height-sm)"
      : (props.size ?? components.value.Input?.size) === "lg"
        ? "h-(--ui-input-height-lg)"
        : "h-(--ui-input-height-md)"
  )
)

const wrappedRootClasses = computed(() =>
  part("root", "flex flex-col gap-1.5", props.class, attrs.class)
)

const standaloneClasses = computed(() => {
  return cn(
    fieldClasses.value,
    "w-full px-3 text-sm ios-field-text text-fg outline-none transition-colors duration-fast placeholder:text-fg-500 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
    part("root"),
    part("field"),
    part("input"),
    props.class,
    attrs.class
  )
})

const innerInputClasses = computed(() => {
  return part(
    "input",
    "h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 text-sm ios-field-text text-fg outline-none transition-colors duration-fast placeholder:text-fg-500 focus:ring-0 disabled:cursor-not-allowed"
  )
})

const passthroughAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})

const focus = () => {
  const target = inputRef.value
  const el = target && "$el" in target ? target.$el : target
  if (el instanceof HTMLElement) {
    el.focus()
  }
}

const handleInput = (event: Event) => {
  model.value = (event.target as HTMLInputElement).value
}

defineExpose({
  focus,
  input: inputRef
})
</script>

<template>
  <div
    v-if="isWrapped()"
    :class="wrappedRootClasses"
  >
    <label
      v-if="props.label"
      :class="part('label', 'text-body-sm text-fg-500 leading-none font-semibold')"
      :for="resolvedId"
    >
      {{ props.label }}
    </label>

    <div
      :class="
        cn(
          'group duration-fast flex items-center gap-2 px-3 transition-[border-color,box-shadow]',
          fieldClasses,
          part('field'),
          props.disabled
            ? 'border-border-200 cursor-not-allowed opacity-50'
            : hasError
              ? 'border-danger bg-danger-light focus-within:border-danger focus-within:ring-danger/20 focus-within:ring-2'
              : 'focus-within:border-primary focus-within:ring-primary/20 focus-within:ring-2'
        )
      "
    >
      <ui-icon
        v-if="props.leadingIcon"
        :icon="props.leadingIcon"
        :size="16"
        :class="
          cn(
            'duration-fast shrink-0 transition-colors',
            hasError ? 'text-danger' : 'text-fg-300 group-focus-within:text-primary'
          )
        "
      />

      <primitive
        ref="inputRef"
        v-bind="{ ...passthroughAttrs, ...errorAttrs }"
        :id="resolvedId"
        :as="props.as"
        :as-child="props.asChild"
        :type="props.type"
        :value="model"
        :placeholder="props.placeholder"
        :disabled="props.disabled ? true : undefined"
        :data-disabled="props.disabled ? '' : undefined"
        :aria-disabled="props.disabled || undefined"
        :class="innerInputClasses"
        @input="handleInput"
      />

      <slot name="trailing" />
    </div>

    <p
      v-if="hasError"
      :id="errorId"
      :class="part('error', 'text-danger-ink text-xs leading-snug')"
    >
      {{ props.error }}
    </p>
  </div>

  <primitive
    v-else
    ref="inputRef"
    v-bind="passthroughAttrs"
    :id="props.id"
    :as="props.as"
    :as-child="props.asChild"
    :type="props.type"
    :value="model"
    :placeholder="props.placeholder"
    :disabled="props.disabled ? true : undefined"
    :data-disabled="props.disabled ? '' : undefined"
    :aria-disabled="props.disabled || undefined"
    :class="standaloneClasses"
    @input="handleInput"
  />
</template>
