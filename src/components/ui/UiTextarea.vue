<script setup lang="ts">
import { type Component, computed, type HTMLAttributes, useAttrs, useId, useSlots } from "vue"
import { Primitive } from "reka-ui"
import { useAssignedProp } from "../../composables/useAssignedProp"
import { useFieldError } from "../../composables/useFieldError"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import type { TextareaResize } from "../../types"
import UiIcon from "./UiIcon.vue"

defineOptions({ inheritAttrs: false })

const { components } = useUiKitConfig()
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Textarea">
    as?: string | Component
    asChild?: boolean
    id?: string
    placeholder?: string
    rows?: number
    disabled?: boolean
    resize?: TextareaResize
    class?: HTMLAttributes["class"]
    label?: string
    error?: string
    leadingIcon?: Component
  }>(),
  {
    ui: undefined,
    as: "textarea",
    id: undefined,
    disabled: false,
    placeholder: undefined,
    rows: undefined,
    resize: undefined,
    class: undefined,
    label: undefined,
    error: undefined,
    leadingIcon: undefined
  }
)
const part = useUiParts("Textarea", props)

const model = defineModel<string>({ default: "" })

const attrs = useAttrs()
const slots = useSlots()
const generatedId = useId()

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

const wrappedRootClasses = computed(() => cn("flex flex-col gap-1.5", props.class, attrs.class))

const resizeClasses = computed(() => ({
  "resize-none": (props.resize ?? components.value.Textarea?.resize ?? "none") === "none",
  "resize-y": (props.resize ?? components.value.Textarea?.resize ?? "none") === "vertical",
  "resize-x": (props.resize ?? components.value.Textarea?.resize ?? "none") === "horizontal",
  resize: (props.resize ?? components.value.Textarea?.resize ?? "none") === "both"
}))

const standaloneClasses = computed(() => {
  return cn(
    "w-full rounded-(--ui-radius-field) border border-(--ui-field-border) bg-(--ui-field-bg) px-3 py-2.5 text-sm ios-field-text text-fg outline-none transition-colors duration-fast placeholder:text-fg-500 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
    resizeClasses.value,
    props.class,
    attrs.class
  )
})

const innerTextareaClasses = computed(() => {
  return cn(
    "min-h-20 min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 py-0 text-sm ios-field-text text-fg outline-none transition-colors duration-fast placeholder:text-fg-500 focus:ring-0 disabled:cursor-not-allowed disabled:opacity-50",
    resizeClasses.value
  )
})

const passthroughAttrs = computed(() => {
  const { class: _class, ...rest } = attrs
  return rest
})

const handleInput = (event: Event) => {
  model.value = (event.target as HTMLTextAreaElement).value
}
</script>

<template>
  <div
    v-if="isWrapped()"
    :class="part('root', wrappedRootClasses)"
  >
    <label
      v-if="props.label"
      :class="part('label', 'text-body-sm text-fg-500 leading-none font-semibold')"
      :for="resolvedId"
    >
      {{ props.label }}
    </label>

    <div
      class="group bg-(--ui-field-bg) duration-fast focus-within:border-primary focus-within:ring-primary/20 flex items-start gap-2 rounded-(--ui-radius-field) border px-3 py-3 transition-[border-color,box-shadow] focus-within:ring-2"
      :class="
        cn(
          hasError
            ? 'border-danger bg-danger-light focus-within:border-danger focus-within:ring-danger/20'
            : 'border-(--ui-field-border)'
        )
      "
    >
      <ui-icon
        v-if="props.leadingIcon"
        :icon="props.leadingIcon"
        :size="16"
        :class="
          cn(
            'duration-fast mt-0.5 shrink-0 transition-colors',
            hasError ? 'text-danger' : 'text-fg-300 group-focus-within:text-primary'
          )
        "
      />

      <primitive
        v-bind="{ ...passthroughAttrs, ...errorAttrs }"
        :id="resolvedId"
        :as="props.as"
        :as-child="props.asChild"
        :rows="props.rows ?? components.Textarea?.rows ?? 4"
        :value="model"
        :placeholder="props.placeholder"
        :disabled="props.disabled ? true : undefined"
        :data-disabled="props.disabled ? '' : undefined"
        :aria-disabled="props.disabled || undefined"
        :class="part('input', innerTextareaClasses)"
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
    v-bind="passthroughAttrs"
    :id="props.id"
    :as="props.as"
    :as-child="props.asChild"
    :rows="props.rows ?? components.Textarea?.rows ?? 4"
    :value="model"
    :placeholder="props.placeholder"
    :disabled="props.disabled ? true : undefined"
    :data-disabled="props.disabled ? '' : undefined"
    :aria-disabled="props.disabled || undefined"
    :class="part('input', standaloneClasses)"
    @input="handleInput"
  />
</template>
