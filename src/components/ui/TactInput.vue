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
import { X } from "@lucide/vue"
import { useAssignedProp } from "../../composables/useAssignedProp"
import { useFieldError } from "../../composables/useFieldError"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { InputLabelPosition, InputSize, InputVariant, UiParts } from "../../types"
import TactIcon from "./TactIcon.vue"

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
    /** Place the label above the field, float it on focus/value, or keep it only for assistive technology. */
    labelPosition?: InputLabelPosition
    error?: string
    size?: InputSize
    variant?: InputVariant
    leadingIcon?: Component
    clearable?: boolean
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
    labelPosition: undefined,
    error: undefined,
    leadingIcon: undefined,
    clearable: false
  }
)
const part = useUiParts("Input", props)

const model = defineModel<string | number>({ default: "" })

const { components, messages } = useUiKitConfig()
const attrs = useAttrs()
const slots = useSlots()
const generatedId = useId()

const inputRef = ref<HTMLInputElement | ComponentPublicInstance | null>(null)
const inputFocused = ref(false)

const { controlId, fieldAttrs } = useFormControl(model, { id: () => props.id })
const resolvedId = computed(() => controlId.value ?? generatedId)
const labelPosition = computed(
  () => props.labelPosition ?? components.value.Input?.labelPosition ?? "above"
)
const floatingLabel = computed(() => Boolean(props.label) && labelPosition.value === "floating")
const hasValue = computed(() => String(model.value ?? "").length > 0)
const isFloated = computed(() => floatingLabel.value && (inputFocused.value || hasValue.value))
const { errorId, errorAttrs, isInvalid } = useFieldError(
  resolvedId,
  () => props.error,
  () => fieldAttrs.value["aria-describedby"]
)
const isAssigned = useAssignedProp()

// A bound `error` counts even while it is empty. Otherwise the first validation message would swap
// the template branch, recreate the field and drop the focus while the user is typing.
const isWrapped = () =>
  Boolean(props.label || props.error || props.leadingIcon || props.clearable || slots.trailing) ||
  isAssigned("error")
const hasError = computed(() => Boolean(props.error))
const isReadonly = () => attrs.readonly !== undefined && attrs.readonly !== false
const showClear = computed(
  () => props.clearable && !props.disabled && !isReadonly() && hasValue.value
)

const handleClear = () => {
  model.value = ""
  focus()
}
const fieldVariant = computed(() => props.variant ?? components.value.Input?.variant ?? "outlined")
const fieldClasses = computed(() =>
  cn(
    variants[fieldVariant.value],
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
    isInvalid.value && "border-danger bg-danger-light focus:border-danger focus:ring-danger/20",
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
const handleFocus = () => {
  inputFocused.value = true
}
const handleBlur = () => {
  inputFocused.value = false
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
      v-if="props.label && !floatingLabel"
      :class="
        part(
          'label',
          labelPosition === 'hidden'
            ? 'sr-only'
            : 'text-body-sm text-fg-500 leading-none font-semibold'
        )
      "
      :for="resolvedId"
    >
      {{ props.label }}
    </label>

    <div
      :data-ui-field="fieldVariant"
      :class="
        cn(
          'group duration-fast flex items-center gap-2 px-3 transition-[border-color,box-shadow]',
          fieldClasses,
          part('field'),
          props.disabled
            ? 'border-border-200 cursor-not-allowed opacity-50'
            : isInvalid
              ? 'border-danger bg-danger-light focus-within:border-danger focus-within:ring-danger/20 focus-within:ring-2'
              : 'focus-within:border-primary focus-within:ring-primary/20 focus-within:ring-2'
        )
      "
    >
      <tact-icon
        v-if="props.leadingIcon"
        :icon="props.leadingIcon"
        :size="16"
        :class="
          cn(
            'duration-fast shrink-0 transition-colors',
            isInvalid ? 'text-danger' : 'text-fg-300 group-focus-within:text-primary'
          )
        "
      />

      <div
        v-if="floatingLabel"
        class="floating-field relative flex h-full min-w-0 flex-1 items-center"
        :data-filled="hasValue ? '' : undefined"
        :data-floated="isFloated ? '' : undefined"
      >
        <primitive
          ref="inputRef"
          v-bind="{ ...passthroughAttrs, ...fieldAttrs, ...errorAttrs }"
          :id="resolvedId"
          :as="props.as"
          :as-child="props.asChild"
          :type="props.type"
          :value="model"
          :placeholder="inputFocused ? props.placeholder : undefined"
          :disabled="props.disabled ? true : undefined"
          :data-disabled="props.disabled ? '' : undefined"
          :aria-disabled="props.disabled || undefined"
          :class="
            cn(
              innerInputClasses,
              'floating-input h-full w-full leading-none',
              !isFloated && 'opacity-0',
              isFloated && 'pt-3'
            )
          "
          @input="handleInput"
          @focus="handleFocus"
          @blur="handleBlur"
        />
        <label
          :class="
            part(
              'label',
              'floating-label text-fg-500 cursor-text absolute inset-x-0 truncate text-start leading-none transition-[top,transform,font-size] duration-(--ui-dur-fast) motion-reduce:transition-none',
              isFloated ? 'top-0.5 translate-y-0 text-[10px]' : 'top-1/2 -translate-y-1/2 text-sm'
            )
          "
          :for="resolvedId"
        >
          {{ props.label }}
        </label>
      </div>

      <primitive
        v-else
        ref="inputRef"
        v-bind="{ ...passthroughAttrs, ...fieldAttrs, ...errorAttrs }"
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
        @focus="handleFocus"
        @blur="handleBlur"
      />

      <button
        v-if="showClear"
        type="button"
        class="text-fg-500 hover:text-fg hover:bg-surface-hover flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-xs transition-colors"
        :aria-label="messages.common.clear"
        @click="handleClear"
      >
        <tact-icon
          :icon="X"
          :size="14"
        />
      </button>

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
    v-bind="{ ...passthroughAttrs, ...fieldAttrs, ...errorAttrs }"
    :id="controlId"
    :as="props.as"
    :as-child="props.asChild"
    :type="props.type"
    :value="model"
    :placeholder="props.placeholder"
    :disabled="props.disabled ? true : undefined"
    :data-disabled="props.disabled ? '' : undefined"
    :aria-disabled="props.disabled || undefined"
    :data-ui-field="fieldVariant"
    :class="standaloneClasses"
    @input="handleInput"
  />
</template>
