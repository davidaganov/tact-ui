<script setup lang="ts">
import {
  computed,
  inject,
  nextTick,
  onBeforeUnmount,
  onBeforeUpdate,
  provide,
  ref,
  shallowRef,
  useId,
  useSlots,
  watch
} from "vue"
import { Info } from "@lucide/vue"
import { fieldKey, type FormControl, formKey } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import TactIcon from "./TactIcon.vue"
import TactTooltip from "./TactTooltip.vue"

const props = defineProps<{
  name?: string
  validate?: (value: unknown) => string | undefined
  label?: string
  tooltip?: string
  error?: string
  hint?: string
  forId?: string
  required?: boolean
}>()
const { messages } = useUiKitConfig()
const form = inject(formKey, null)
const slots = useSlots()
const generated = useId()
const id = computed(() => props.forId ?? generated)
const labelId = `${generated}-label`
const controls = shallowRef<FormControl[]>([])
// The label belongs to the first control, whose id the app may have chosen
const labelTarget = computed(() => controls.value[0]?.id() ?? id.value)
const localError = ref<string>()
const edited = ref(false)
let resetting = false
const submitted = ref(false)
const serverError = computed(() => (props.name ? form?.errors()?.[props.name] : undefined))
watch([serverError, () => form?.errors()], () => {
  edited.value = false
})
const error = computed(
  () => props.error || (!edited.value && serverError.value) || localError.value
)
const invalid = computed(() => Boolean(error.value))
// The slot may be empty as long as there is no error
const hasErrorSlot = ref(Boolean(slots.error))
const hasLabelSlot = ref(Boolean(slots.label))
onBeforeUpdate(() => {
  hasErrorSlot.value = Boolean(slots.error)
  hasLabelSlot.value = Boolean(slots.label)
})
const describedBy = computed(
  () =>
    [
      props.hint && !invalid.value && id.value + "-hint",
      (invalid.value || hasErrorSlot.value) && id.value + "-feedback"
    ]
      .filter(Boolean)
      .join(" ") || undefined
)
const attrs = computed(() => ({
  ...(invalid.value && { "aria-invalid": true }),
  ...(describedBy.value && { "aria-describedby": describedBy.value }),
  ...(props.required && { "aria-required": true })
}))
const readValue = () => {
  const values = controls.value.map((control) => control.value())
  return values.length > 1 ? values : values[0]
}
const validate = () => {
  // A control that is not from the library has no value here, the app has to check it
  const isIncomplete = controls.value.some((control) => control.isEmpty())
  localError.value =
    props.validate?.(readValue()) ||
    (props.required && isIncomplete ? messages.value.common.required : undefined)
  return !error.value && !controls.value.some((control) => control.isInvalid())
}
const handleBlur = (event: FocusEvent) => {
  if (
    event.currentTarget instanceof Element &&
    event.relatedTarget instanceof Node &&
    event.currentTarget.contains(event.relatedTarget)
  )
    return
  if (form?.mode() === "onBlur") validate()
}
provide(fieldKey, {
  idFor: (control) => (controls.value[0] === control ? id.value : undefined),
  labelFor: (control) =>
    controls.value[0] === control && (props.label || hasLabelSlot.value) ? labelId : undefined,
  attrs,
  connect: (control) => {
    controls.value = [...controls.value, control]
    return () => {
      controls.value = controls.value.filter((other) => other !== control)
    }
  },
  change: () => {
    if (resetting) return
    edited.value = true
    if (form?.mode() === "onChange" || (submitted.value && form?.mode() === "onSubmit")) validate()
  }
})
const unregister = form?.register({
  name: () => props.name,
  value: readValue,
  validate: () => {
    submitted.value = true
    return validate()
  },
  reset: () => {
    submitted.value = false
    edited.value = true
    localError.value = undefined
    resetting = true
    controls.value.forEach((control) => control.reset())
    void nextTick(() => {
      resetting = false
    })
  }
})
onBeforeUnmount(() => unregister?.())
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5">
    <div
      v-if="props.label || $slots.label"
      class="flex items-center gap-1.5"
    >
      <label
        :id="labelId"
        class="text-fg-500 text-xs font-medium tracking-wide"
        :for="labelTarget"
      >
        <slot name="label">
          {{ props.label }}
        </slot>
        <span
          v-if="props.required"
          class="text-danger-ink ms-0.5"
        >
          *
        </span>
      </label>
      <tact-tooltip
        v-if="props.tooltip"
        tap
        :content="props.tooltip"
      >
        <button
          type="button"
          class="text-fg-500 hover:text-fg focus-visible:ring-primary inline-flex cursor-help items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
          :aria-label="props.tooltip"
        >
          <tact-icon
            :icon="Info"
            :size="14"
          />
        </button>
      </tact-tooltip>
    </div>

    <div
      class="min-w-0"
      @focusout="handleBlur"
    >
      <slot
        :id="id"
        :attrs="attrs"
        :described-by="describedBy"
        :invalid="invalid"
      />
    </div>

    <p
      v-if="props.hint && !invalid"
      :id="id + '-hint'"
      class="text-fg-500 text-xs leading-snug"
    >
      {{ props.hint }}
    </p>

    <transition
      enter-active-class="transition-all duration-fast ease-out"
      enter-from-class="opacity-0 -translate-y-1"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-fast ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-1"
    >
      <div
        v-if="error || $slots.error"
        :id="id + '-feedback'"
        role="alert"
      >
        <slot
          name="error"
          :error="error"
        >
          <span
            v-if="error"
            class="text-danger-ink text-xs leading-snug"
          >
            {{ error }}
          </span>
        </slot>
      </div>
    </transition>
  </div>
</template>
