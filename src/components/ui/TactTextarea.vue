<script setup lang="ts">
import {
  type Component,
  type ComponentPublicInstance,
  computed,
  type HTMLAttributes,
  nextTick,
  onMounted,
  ref,
  useAttrs,
  useId,
  useSlots,
  watch
} from "vue"
import { Primitive } from "reka-ui"
import { useAssignedProp } from "../../composables/useAssignedProp"
import { useFieldError } from "../../composables/useFieldError"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { cn } from "../../lib/cn"
import type { UiParts } from "../../types"
import type { TextareaResize } from "../../types"
import TactIcon from "./TactIcon.vue"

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
    autoResize?: boolean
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
    autoResize: false,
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
const textareaRef = ref<HTMLTextAreaElement | ComponentPublicInstance | null>(null)

const getTextareaElement = (): HTMLTextAreaElement | null => {
  const target = textareaRef.value
  const el = target && "$el" in target ? target.$el : target
  return el instanceof HTMLTextAreaElement ? el : null
}

const syncHeight = () => {
  if (!props.autoResize) return
  const el = getTextareaElement()
  if (!el) return
  el.style.height = "auto"
  // The height includes the borders, the content does not
  const { borderTopWidth, borderBottomWidth } = getComputedStyle(el)
  const borders = (parseFloat(borderTopWidth) || 0) + (parseFloat(borderBottomWidth) || 0)
  el.style.height = `${el.scrollHeight + borders}px`
}

const focus = () => {
  getTextareaElement()?.focus()
}

const { controlId, fieldAttrs } = useFormControl(model, { id: () => props.id })
const resolvedId = computed(() => controlId.value ?? generatedId)
const { errorId, errorAttrs, isInvalid } = useFieldError(
  resolvedId,
  () => props.error,
  () => fieldAttrs.value["aria-describedby"]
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
    "w-full rounded-[min(var(--ui-radius-field),var(--ui-radius-lg))] border border-(--ui-field-border) bg-(--ui-field-bg) px-3 py-2.5 text-sm ios-field-text text-fg outline-none transition-colors duration-fast placeholder:text-fg-500 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
    isInvalid.value && "border-danger bg-danger-light focus:border-danger focus:ring-danger/20",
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
  syncHeight()
}

watch(model, () => {
  if (props.autoResize) void nextTick(syncHeight)
})

onMounted(() => {
  if (props.autoResize) syncHeight()
})

defineExpose({
  focus,
  textarea: textareaRef
})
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
      class="group bg-(--ui-field-bg) duration-fast focus-within:border-primary focus-within:ring-primary/20 flex items-start gap-2 rounded-[min(var(--ui-radius-field),var(--ui-radius-lg))] border px-3 py-3 transition-[border-color,box-shadow] focus-within:ring-2"
      :class="
        cn(
          isInvalid
            ? 'border-danger bg-danger-light focus-within:border-danger focus-within:ring-danger/20'
            : 'border-(--ui-field-border)'
        )
      "
    >
      <tact-icon
        v-if="props.leadingIcon"
        :icon="props.leadingIcon"
        :size="16"
        :class="
          cn(
            'duration-fast mt-0.5 shrink-0 transition-colors',
            isInvalid ? 'text-danger' : 'text-fg-300 group-focus-within:text-primary'
          )
        "
      />

      <primitive
        ref="textareaRef"
        v-bind="{ ...passthroughAttrs, ...fieldAttrs, ...errorAttrs }"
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
    ref="textareaRef"
    v-bind="{ ...passthroughAttrs, ...fieldAttrs, ...errorAttrs }"
    :id="controlId"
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
