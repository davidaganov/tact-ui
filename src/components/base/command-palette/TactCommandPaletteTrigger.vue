<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { Search } from "@lucide/vue"
import { useUiKitConfig } from "../../../composables/useUiKitConfig"
import { useUiParts } from "../../../composables/useUiParts"
import type { ButtonSize, CommandPaletteTriggerVariant, UiParts } from "../../../types"
import TactButton from "../../ui/TactButton.vue"
import TactIcon from "../../ui/TactIcon.vue"

const props = withDefaults(
  defineProps<{
    placeholder: string
    title: string
    mobileLabel: string
    size?: ButtonSize
    variant?: CommandPaletteTriggerVariant
    ui?: UiParts<"CommandPaletteTrigger">
    testId?: string
    mobileTestId?: string
  }>(),
  {
    size: undefined,
    variant: undefined,
    ui: undefined,
    testId: undefined,
    mobileTestId: undefined
  }
)

const emit = defineEmits<{
  open: []
}>()

const { components } = useUiKitConfig()
const part = useUiParts("CommandPaletteTrigger", props)
const resolvedSize = computed<ButtonSize>(
  () => props.size ?? components.value.CommandPaletteTrigger?.size ?? "sm"
)
const resolvedVariant = computed<CommandPaletteTriggerVariant>(
  () => props.variant ?? components.value.CommandPaletteTrigger?.variant ?? "subtle"
)

const sizeClasses = computed(() => {
  switch (resolvedSize.value) {
    case "xs":
      return "h-(--ui-control-h-xs) px-2 text-xs"
    case "md":
      return "h-(--ui-button-height-md) px-3 text-body-md"
    case "lg":
      return "h-(--ui-button-height-lg) px-3.5 text-sm"
    case "sm":
    default:
      return "h-(--ui-button-height-sm) px-2.5 text-xs"
  }
})

const variantClasses = computed(() => {
  switch (resolvedVariant.value) {
    case "outline":
      return "border-(--ui-field-border) bg-(--ui-field-bg) hover:border-border-300 hover:bg-surface-hover"
    case "ghost":
      return "border-transparent bg-transparent hover:bg-surface-hover"
    case "subtle":
    default:
      return "border-border-200 bg-surface-100 hover:border-primary-300 hover:bg-surface-200"
  }
})

const shortcutLabel = ref("Ctrl K")

const handleOpen = () => {
  emit("open")
}

onMounted(() => {
  const uaData = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
  const platform = uaData?.platform || navigator.platform || navigator.userAgent
  if (/mac|iphone|ipad|ipod/i.test(platform)) {
    shortcutLabel.value = "⌘K"
  }
})
</script>

<template>
  <div :class="part('root', 'flex items-center')">
    <button
      type="button"
      :class="
        part(
          'button',
          'group hidden w-44 max-w-full cursor-pointer items-center justify-between gap-2 rounded-(--ui-input-radius) border text-fg-500 transition-all hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex md:w-52 lg:w-60',
          sizeClasses,
          variantClasses
        )
      "
      :data-testid="props.testId"
      @click="handleOpen"
    >
      <div class="flex min-w-0 items-center gap-2">
        <tact-icon
          :class="part('icon', 'shrink-0 text-fg-400 transition-colors group-hover:text-fg')"
          :icon="Search"
          :size="14"
        />
        <span
          :class="part('placeholder', 'truncate text-fg-500 transition-colors group-hover:text-fg')"
        >
          {{ props.placeholder }}
        </span>
      </div>

      <kbd
        :class="
          part(
            'shortcut',
            'shrink-0 rounded border border-border-200 bg-surface px-1.5 py-0.5 font-mono text-[10px] font-medium text-fg-500 shadow-xs'
          )
        "
      >
        {{ shortcutLabel }}
      </kbd>
    </button>

    <tact-button
      variant="ghost"
      :size="resolvedSize"
      :class="part('mobileButton', 'overflow-hidden sm:hidden')"
      icon
      :title="props.title"
      :aria-label="props.mobileLabel"
      :prepend-icon="Search"
      :data-testid="props.mobileTestId"
      @click="handleOpen"
    />
  </div>
</template>
