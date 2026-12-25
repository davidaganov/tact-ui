<script setup lang="ts">
import { Pencil, RotateCcw } from "@lucide/vue"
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
    editLabel: "Edit",
    regenerateLabel: "Regenerate",
    copyLabel: "Copy"
  }
)

const emit = defineEmits<{
  edit: []
  regenerate: []
}>()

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
      class="max-w-full rounded-(--ui-card-radius) px-3.5 py-2.5 text-sm"
      :class="
        props.role === 'user'
          ? 'border-primary/25 bg-primary-50 text-fg max-w-[85%] border'
          : 'border-border-200 bg-surface text-fg w-full border'
      "
    >
      <slot />
    </div>

    <div
      class="text-fg-500 flex items-center gap-1 px-1 text-[11px] opacity-80 transition-opacity group-hover:opacity-100"
    >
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
        :title="props.copyLabel"
        :aria-label="props.copyLabel"
      />

      <tact-button
        v-if="props.editable"
        color="neutral"
        variant="ghost"
        size="xs"
        icon
        :disabled="props.disabled"
        :title="props.editLabel"
        :aria-label="props.editLabel"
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
        :title="props.regenerateLabel"
        :aria-label="props.regenerateLabel"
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
