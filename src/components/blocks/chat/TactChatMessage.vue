<script setup lang="ts">
import { computed } from "vue"
import { Pencil, RotateCcw } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import TactButton from "../../ui/TactButton.vue"
import TactCopyButton from "../../ui/TactCopyButton.vue"
import TactIcon from "../../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    role: "user" | "assistant" | "system"
    timestamp?: string
    copyText?: string
    editable?: boolean
    regeneratable?: boolean
    disabled?: boolean
    editLabel?: string
    regenerateLabel?: string
    copyLabel?: string
  }>(),
  {
    timestamp: undefined,
    copyText: undefined,
    editable: false,
    regeneratable: false,
    disabled: false,
    editLabel: undefined,
    regenerateLabel: undefined,
    copyLabel: undefined
  }
)

const emit = defineEmits<{
  edit: []
  regenerate: []
}>()

const { messages } = useUiKitConfig()
const resolvedEditLabel = computed(() => props.editLabel ?? messages.value.common.edit)
const resolvedRegenerateLabel = computed(
  () => props.regenerateLabel ?? messages.value.common.regenerate
)
const resolvedCopyLabel = computed(() => props.copyLabel ?? messages.value.common.copy)

const handleEdit = () => {
  emit("edit")
}

const handleRegenerate = () => {
  emit("regenerate")
}
</script>

<template>
  <div
    class="group flex flex-col gap-1"
    :class="props.role === 'user' ? 'items-end' : 'items-start'"
  >
    <div
      class="min-w-0 max-w-full wrap-anywhere rounded-(--ui-card-radius) p-(--ui-cell-padding) text-sm"
      :class="
        props.role === 'user'
          ? 'border-primary/25 bg-primary-50 text-fg max-w-[85%] border'
          : 'border-border-200 bg-surface text-fg w-full border'
      "
    >
      <slot />
    </div>

    <div class="text-fg-500 flex flex-wrap items-center gap-1 px-1 text-[11px]">
      <span
        v-if="props.timestamp"
        class="font-mono tabular-nums"
      >
        {{ props.timestamp }}
      </span>

      <tact-copy-button
        v-if="props.copyText"
        variant="ghost"
        size="xs"
        icon-only
        :icon-size="13"
        :value="props.copyText"
        :title="resolvedCopyLabel"
        :aria-label="resolvedCopyLabel"
      />

      <tact-button
        v-if="props.editable"
        color="neutral"
        variant="ghost"
        size="xs"
        icon
        :disabled="props.disabled"
        :title="resolvedEditLabel"
        :aria-label="resolvedEditLabel"
        @click="handleEdit"
      >
        <tact-icon
          :icon="Pencil"
          :size="13"
        />
      </tact-button>

      <tact-button
        v-if="props.regeneratable"
        color="neutral"
        variant="ghost"
        size="xs"
        icon
        :disabled="props.disabled"
        :title="resolvedRegenerateLabel"
        :aria-label="resolvedRegenerateLabel"
        @click="handleRegenerate"
      >
        <tact-icon
          :icon="RotateCcw"
          :size="13"
        />
      </tact-button>

      <slot name="actions" />
    </div>
  </div>
</template>
