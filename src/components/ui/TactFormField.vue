<script setup lang="ts">
import { computed, provide, useId } from "vue"
import { Info } from "@lucide/vue"
import { FORM_FIELD_KEY } from "../../composables/useFieldError"
import TactIcon from "./TactIcon.vue"
import TactTooltip from "./TactTooltip.vue"

const props = defineProps<{
  label?: string
  tooltip?: string
  error?: string
  hint?: string
  forId?: string
  required?: boolean
}>()

const id = useId()
const hintId = `${id}-hint`
const errorId = `${id}-error`
const invalid = computed(() => Boolean(props.error))
const describedBy = computed(() => {
  if (invalid.value) return errorId
  return props.hint ? hintId : undefined
})

// The fields of the library read this themselves, any other control gets it from the slot
provide(FORM_FIELD_KEY, { describedBy, invalid })
</script>

<template>
  <div class="flex min-w-0 flex-col gap-1.5">
    <div
      v-if="props.label || $slots.label"
      class="flex items-center gap-1.5"
    >
      <label
        class="text-fg-500 text-xs font-medium tracking-wide"
        :for="props.forId"
      >
        <slot name="label">
          {{ props.label }}
        </slot>
        <span
          v-if="props.required"
          class="text-danger-ink ml-0.5"
        >
          *
        </span>
      </label>
      <tact-tooltip
        v-if="props.tooltip"
        :content="props.tooltip"
      >
        <button
          type="button"
          class="text-fg-500 hover:text-fg focus-visible:ring-primary/40 flex cursor-help rounded-full transition-colors focus-visible:ring-2 focus-visible:outline-none"
          :aria-label="props.tooltip"
        >
          <tact-icon
            :icon="Info"
            :size="14"
          />
        </button>
      </tact-tooltip>
    </div>

    <div class="min-w-0">
      <slot
        :described-by="describedBy"
        :invalid="invalid"
      />
    </div>

    <p
      v-if="props.hint && !props.error"
      :id="hintId"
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
        v-if="props.error || $slots.error"
        :id="errorId"
        :class="$slots.error ? 'empty:hidden' : 'text-danger-ink text-xs leading-snug'"
      >
        <slot name="error">{{ props.error }}</slot>
      </div>
    </transition>
  </div>
</template>
