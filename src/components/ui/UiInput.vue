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
import { cn } from "../../lib/cn"
import type { InputSize } from "../../types"
import UiIcon from "./UiIcon.vue"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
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
    leadingIcon?: Component
  }>(),
  {
    as: "input",
    type: "text",
    id: undefined,
    disabled: false,
    placeholder: undefined,
    class: undefined,
    label: undefined,
    error: undefined,
    size: "md",
    leadingIcon: undefined
  }
)

const model = defineModel<string>({ default: "" })

const attrs = useAttrs()
const slots = useSlots()
const generatedId = useId()

const inputRef = ref<HTMLInputElement | ComponentPublicInstance | null>(null)

const resolvedId = computed(() => props.id ?? generatedId)
const isWrapped = computed(() =>
  Boolean(props.label || props.error || props.leadingIcon || slots.trailing)
)
const hasError = computed(() => Boolean(props.error))
const wrapperHeightClass = computed(() => (props.size === "sm" ? "h-9" : "h-11.5"))

const wrappedRootClasses = computed(() => cn("flex flex-col gap-1.5", props.class, attrs.class))

const standaloneClasses = computed(() => {
  return cn(
    props.size === "sm" ? "h-9" : "h-11.5",
    "w-full rounded-sm border border-border-200 bg-surface px-3 text-sm text-fg outline-none transition-colors duration-fast placeholder:text-fg-300 focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:cursor-not-allowed disabled:opacity-50",
    props.class,
    attrs.class
  )
})

const innerInputClasses = computed(() => {
  return cn(
    "h-auto min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 text-sm text-fg outline-none transition-colors duration-fast placeholder:text-fg-300 focus:ring-0 disabled:cursor-not-allowed"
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
    v-if="isWrapped"
    :class="wrappedRootClasses"
  >
    <label
      v-if="props.label"
      class="text-body-sm text-fg-500 leading-none font-semibold"
      :for="resolvedId"
    >
      {{ props.label }}
    </label>

    <div
      class="group bg-surface duration-fast flex items-center gap-2 rounded-sm border px-3 transition-[border-color,box-shadow]"
      :class="
        cn(
          wrapperHeightClass,
          props.disabled
            ? 'border-border-200 cursor-not-allowed opacity-50'
            : hasError
              ? 'border-danger bg-danger-light focus-within:border-danger focus-within:ring-danger/20'
              : 'border-border-200 focus-within:border-primary focus-within:ring-primary/20 focus-within:ring-2'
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
        v-bind="passthroughAttrs"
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
      class="text-danger text-xs leading-snug"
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
