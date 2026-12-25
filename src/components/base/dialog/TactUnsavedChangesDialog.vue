<script setup lang="ts">
import { computed } from "vue"
import { DialogDescription, DialogTitle } from "reka-ui"
import { AlertTriangle, Check } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import TactButton from "../../ui/TactButton.vue"
import TactDialog from "../../ui/TactDialog.vue"
import TactIcon from "../../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    saving?: boolean
    title?: string
    description?: string
    discardLabel?: string
    stayLabel?: string
    saveLabel?: string
  }>(),
  {
    saving: false,
    title: undefined,
    description: undefined,
    discardLabel: undefined,
    stayLabel: undefined,
    saveLabel: undefined
  }
)

const open = defineModel<boolean>({ default: false })

const emit = defineEmits<{
  (e: "stay"): void
  (e: "discard"): void
  (e: "save"): void
}>()

const { messages } = useUiKitConfig()

const resolvedTitle = computed(() => props.title ?? messages.value.unsavedChangesDialog.title)
const resolvedDescription = computed(
  () => props.description ?? messages.value.unsavedChangesDialog.description
)
const resolvedDiscardLabel = computed(
  () => props.discardLabel ?? messages.value.unsavedChangesDialog.discard
)
const resolvedStayLabel = computed(
  () => props.stayLabel ?? messages.value.unsavedChangesDialog.stay
)
const resolvedSaveLabel = computed(() => props.saveLabel ?? messages.value.common.save)

const handleStay = () => {
  if (props.saving) return
  open.value = false
  emit("stay")
}

const handleDiscard = () => {
  if (props.saving) return
  emit("discard")
}

const handleSaveAndLeave = () => {
  if (props.saving) return
  emit("save")
}

// Escape and a click outside answer the question too: nothing is discarded, the user stays
const handleOpenUpdate = (value: boolean) => {
  if (value) open.value = true
  else handleStay()
}
</script>

<template>
  <tact-dialog
    :model-value="open"
    max-width="max-w-lg"
    :prevent-open-auto-focus="true"
    @update:model-value="handleOpenUpdate"
  >
    <div class="flex flex-col items-center text-center">
      <div
        class="bg-warning-50 text-warning-ink mb-4 flex size-12 items-center justify-center rounded-full"
      >
        <tact-icon
          :icon="AlertTriangle"
          :size="24"
        />
      </div>

      <dialog-title class="text-h4 text-fg font-bold">
        {{ resolvedTitle }}
      </dialog-title>

      <dialog-description class="text-body-sm text-fg-500 mt-2.5 max-w-md">
        {{ resolvedDescription }}
      </dialog-description>

      <div
        class="border-border-100 mt-6 flex w-full flex-col-reverse gap-2.5 border-t pt-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <tact-button
          color="danger"
          variant="ghost"
          size="md"
          class="w-full sm:w-auto"
          :disabled="props.saving"
          @click="handleDiscard"
        >
          {{ resolvedDiscardLabel }}
        </tact-button>

        <div class="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
          <tact-button
            variant="outline"
            size="md"
            class="w-full sm:w-auto"
            :disabled="props.saving"
            @click="handleStay"
          >
            {{ resolvedStayLabel }}
          </tact-button>

          <tact-button
            variant="solid"
            size="md"
            class="w-full sm:w-auto"
            :prepend-icon="Check"
            :loading="props.saving"
            @click="handleSaveAndLeave"
          >
            {{ resolvedSaveLabel }}
          </tact-button>
        </div>
      </div>
    </div>
  </tact-dialog>
</template>
