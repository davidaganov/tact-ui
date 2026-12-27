<script setup lang="ts">
import { type Component, computed } from "vue"
import { ArrowLeft, MapPinOff } from "@lucide/vue"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import type { StatusPageTone } from "../../types"
import TactButton from "../ui/TactButton.vue"
import TactCard from "../ui/TactCard.vue"
import TactIcon from "../ui/TactIcon.vue"

const TONE_MAP: Record<
  StatusPageTone,
  {
    dot: string
    iconBox: string
  }
> = {
  primary: {
    dot: "bg-primary",
    iconBox: "border-primary-200 bg-primary-50/70 text-primary"
  },
  danger: {
    dot: "bg-danger",
    iconBox: "border-danger/25 bg-danger-light text-danger"
  }
}

const props = withDefaults(
  defineProps<{
    code: string
    statusLabel: string
    title: string
    subtitle: string
    path?: string
    icon?: Component
    tone?: StatusPageTone
    actionLabel?: string
    showAction?: boolean
  }>(),
  {
    path: undefined,
    icon: undefined,
    tone: "primary",
    actionLabel: undefined,
    showAction: true
  }
)

const emit = defineEmits<{
  (e: "action"): void
}>()

const { messages } = useUiKitConfig()

const toneStyles = computed(() => TONE_MAP[props.tone])
const resolvedIcon = computed(() => props.icon ?? MapPinOff)
const resolvedActionLabel = computed(() => props.actionLabel ?? messages.value.statusPage.goHome)

const handleAction = () => {
  emit("action")
}
</script>

<template>
  <div
    class="bg-surface-50 flex min-h-screen flex-col items-center justify-center px-4 py-8 sm:px-6"
  >
    <div
      v-if="$slots.logo || $slots['header-actions']"
      class="mb-5 flex w-full max-w-lg items-center justify-between gap-4"
    >
      <div>
        <slot name="logo" />
      </div>
      <div>
        <slot name="header-actions" />
      </div>
    </div>

    <tact-card
      class="bg-surface w-full max-w-lg"
      :padding="false"
    >
      <div
        class="border-border-100 bg-surface-50/80 flex items-center justify-between gap-3 border-b px-5 py-3"
      >
        <div class="text-fg-700 flex items-center gap-2 font-mono text-xs font-medium tabular-nums">
          <span
            class="size-2 shrink-0 rounded-xs"
            :class="toneStyles.dot"
          />
          <span>{{ props.code }}</span>
          <span
            class="text-fg-300"
            aria-hidden="true"
          >
            ·
          </span>
          <span class="text-fg-500">{{ props.statusLabel }}</span>
        </div>

        <span
          v-if="props.path"
          class="bg-surface text-fg-500 ring-border-100 max-w-44 truncate rounded-xs px-2 py-0.5 font-mono text-[11px] ring-1 sm:max-w-60"
          :title="props.path"
        >
          {{ props.path }}
        </span>
      </div>

      <div class="px-6 py-8 text-center sm:px-10 sm:py-10">
        <div
          class="shadow-1 mx-auto mb-5 flex size-14 items-center justify-center rounded-xl border"
          :class="toneStyles.iconBox"
        >
          <tact-icon
            :icon="resolvedIcon"
            :size="26"
          />
        </div>

        <h1 class="text-h2 text-fg-900 font-semibold tracking-tight">
          {{ props.title }}
        </h1>

        <p class="text-body-sm text-fg-500 mx-auto mt-2.5 max-w-sm leading-relaxed">
          {{ props.subtitle }}
        </p>

        <div
          v-if="$slots.actions || props.showAction"
          class="mt-7 flex flex-col items-center justify-center gap-2.5 sm:flex-row"
        >
          <slot name="actions">
            <tact-button
              variant="solid"
              size="md"
              class="w-full sm:w-auto"
              :prepend-icon="ArrowLeft"
              @click="handleAction"
            >
              {{ resolvedActionLabel }}
            </tact-button>
          </slot>
        </div>
      </div>
    </tact-card>
  </div>
</template>
