<script setup lang="ts">
import { computed, ref } from "vue"
import { ArrowUp, Square } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"
import TactTextarea from "../../ui/TactTextarea.vue"

const props = withDefaults(
  defineProps<{
    placeholder?: string
    loading?: boolean
    disabled?: boolean
    canSubmit?: boolean
    sendLabel?: string
    stopLabel?: string
  }>(),
  {
    placeholder: undefined,
    loading: false,
    disabled: false,
    canSubmit: undefined,
    sendLabel: undefined,
    stopLabel: undefined
  }
)

const model = defineModel<string>({ default: "" })

const emit = defineEmits<{
  submit: [text: string]
  stop: []
}>()

const { messages } = useUiKitConfig()
const resolvedPlaceholder = computed(() => props.placeholder ?? messages.value.common.typeMessage)
const resolvedSendLabel = computed(() => props.sendLabel ?? messages.value.common.send)
const resolvedStopLabel = computed(() => props.stopLabel ?? messages.value.common.stop)

const textareaRef = ref<InstanceType<typeof TactTextarea> | null>(null)

const isSubmittable = computed(() => {
  if (props.disabled || props.loading) return false
  if (props.canSubmit !== undefined) return props.canSubmit
  return model.value.trim().length > 0
})

const handleSubmit = () => {
  if (!isSubmittable.value) return
  emit("submit", model.value)
}

const handleStop = () => {
  emit("stop")
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    handleSubmit()
  }
}

const focus = () => {
  textareaRef.value?.focus()
}

defineExpose({ focus })
</script>

<template>
  <div
    class="border-border-200 bg-surface focus-within:border-primary focus-within:ring-primary/20 rounded-(--ui-card-radius) border transition-[border-color,box-shadow] focus-within:ring-2"
  >
    <div
      v-if="$slots.attachments"
      class="border-border-200 flex flex-wrap items-center gap-1.5 border-b px-3 py-2"
    >
      <slot name="attachments" />
    </div>

    <div class="px-3 pt-2.5 pb-1.5">
      <tact-textarea
        ref="textareaRef"
        v-model="model"
        auto-resize
        :rows="1"
        :disabled="props.disabled"
        :placeholder="resolvedPlaceholder"
        class="max-h-40 rounded-none border-0 bg-transparent p-0 focus:ring-0"
        @keydown="handleKeydown"
      />
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 px-2.5 pb-2">
      <div class="flex min-w-0 flex-wrap items-center gap-1">
        <slot name="toolbar" />
      </div>

      <tact-button
        v-if="props.loading"
        color="danger"
        variant="soft"
        size="sm"
        icon
        :title="resolvedStopLabel"
        :aria-label="resolvedStopLabel"
        @click="handleStop"
      >
        <tact-icon
          :icon="Square"
          :size="13"
        />
      </tact-button>

      <tact-button
        v-else
        color="primary"
        variant="solid"
        size="sm"
        icon
        :disabled="!isSubmittable"
        :title="resolvedSendLabel"
        :aria-label="resolvedSendLabel"
        @click="handleSubmit"
      >
        <tact-icon
          :icon="ArrowUp"
          :size="15"
        />
      </tact-button>
    </div>
  </div>
</template>
