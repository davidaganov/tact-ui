<script setup lang="ts">
import { computed, ref, useId } from "vue"
import {
  ColorFieldInput,
  ColorFieldRoot,
  ColorSwatch,
  ColorSwatchPickerItem,
  ColorSwatchPickerItemSwatch,
  ColorSwatchPickerRoot,
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger
} from "reka-ui"
import { Check } from "@lucide/vue"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { InputSize, UiParts } from "../../types"
import TactColorArea from "./TactColorArea.vue"
import TactColorSlider from "./TactColorSlider.vue"
import TactIcon from "./TactIcon.vue"

const SIZE_CLASSES: Record<InputSize, string> = {
  sm: "h-(--ui-control-h-sm) py-(--ui-control-inset-sm) ps-(--ui-control-inset-sm) pe-(--ui-control-px-sm) text-xs",
  md: "h-(--ui-control-h-md) py-(--ui-control-inset-md) ps-(--ui-control-inset-md) pe-(--ui-control-px-md) text-sm",
  lg: "h-(--ui-control-h-lg) py-(--ui-control-inset-lg) ps-(--ui-control-inset-lg) pe-(--ui-control-px-lg) text-base"
}

const INSET_VAR: Record<InputSize, string> = {
  sm: "--ui-control-inset-sm",
  md: "--ui-control-inset-md",
  lg: "--ui-control-inset-lg"
}

const { components, locale, messages } = useUiKitConfig()
const props = withDefaults(
  defineProps<{
    ui?: UiParts<"ColorPicker">
    label?: string
    presets?: readonly string[]
    disabled?: boolean
    showRgb?: boolean
    size?: InputSize
    align?: "start" | "center" | "end"
    side?: "top" | "bottom" | "left" | "right"
    testId?: string
  }>(),
  {
    ui: undefined,
    label: undefined,
    presets: () => [],
    disabled: false,
    showRgb: false,
    size: "md",
    align: undefined,
    side: "bottom",
    testId: undefined
  }
)
const part = useUiParts("ColorPicker", props)

const modelValue = defineModel<string>({ default: "#7251b5" })
const triggerId = useId()
const labelId = `${triggerId}-label`
const { buttonAttrs } = useFormControl(modelValue, {
  fallbackId: triggerId,
  labelId: () => (props.label ? labelId : undefined)
})

const open = ref(false)
const normalizedHex = computed(() => modelValue.value || "#7251b5")
const swatchRadius = computed(
  () => `max(0px, calc(var(--ui-input-radius) - var(${INSET_VAR[props.size]})))`
)

// Reka UI has names for colors, like "vibrant light red", but only in English
const colorName = (color: string) => (locale.value.code.startsWith("en") ? undefined : color)

const handleUpdateColor = (value: unknown) => {
  if (typeof value === "string" && value.length > 0) {
    modelValue.value = value
  }
}
</script>

<template>
  <div class="inline-flex flex-col gap-1.5">
    <span
      v-if="props.label"
      :id="labelId"
      :class="part('label', 'text-body-sm text-fg-700 font-medium')"
    >
      {{ props.label }}
    </span>

    <popover-root
      v-model:open="open"
      @update:open="(val) => val && initFocusModality()"
    >
      <popover-trigger
        as-child
        :disabled="props.disabled"
      >
        <slot
          name="trigger"
          :color="normalizedHex"
          :open="open"
        >
          <button
            v-bind="buttonAttrs"
            type="button"
            :class="
              part(
                'trigger',
                'border-border-200 bg-surface text-fg hover:border-border-300 focus-visible:ring-primary inline-flex cursor-pointer items-center gap-2.5 rounded-(--ui-input-radius) border font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger',
                SIZE_CLASSES[props.size]
              )
            "
            :disabled="props.disabled"
            :data-testid="props.testId"
          >
            <color-swatch
              class="border-border-200 aspect-square h-full shrink-0 border bg-(--reka-color-swatch-color)"
              :style="{ borderRadius: swatchRadius }"
              :color="normalizedHex"
              :label="colorName(normalizedHex)"
            />
            <span class="font-mono text-xs uppercase">{{ normalizedHex }}</span>
          </button>
        </slot>
      </popover-trigger>

      <popover-portal>
        <popover-content
          data-ui-panel="dropdown"
          :class="
            part(
              'content',
              'border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-popover) w-64 max-h-(--reka-popover-content-available-height) overflow-auto rounded-(--ui-dropdown-radius) border p-(--ui-cell-padding) outline-none'
            )
          "
          :side="props.side"
          :align="props.align ?? components.ColorPicker?.align ?? 'start'"
          :side-offset="8"
          :collision-padding="12"
          @close-auto-focus="preventPointerCloseAutoFocus"
        >
          <div class="flex flex-col gap-3">
            <tact-color-area
              :model-value="normalizedHex"
              :disabled="props.disabled"
              @update:model-value="handleUpdateColor"
            />

            <tact-color-slider
              :model-value="normalizedHex"
              :disabled="props.disabled"
              @update:model-value="handleUpdateColor"
            />

            <div class="flex items-center gap-2">
              <color-swatch
                class="border-border-200 size-8 shrink-0 rounded-md border bg-(--reka-color-swatch-color)"
                :color="normalizedHex"
                :label="colorName(normalizedHex)"
              />
              <color-field-root
                class="flex-1"
                :model-value="normalizedHex"
                :disabled="props.disabled"
                @update:model-value="handleUpdateColor"
              >
                <color-field-input
                  class="border-border-200 bg-surface-50 text-fg ios-field-text focus:border-primary focus:ring-1 focus:ring-primary h-(--ui-control-h-sm) w-full rounded-(--ui-input-radius) border px-2.5 font-mono text-xs uppercase outline-none"
                  :aria-label="messages.common.hexColor"
                />
              </color-field-root>
            </div>

            <div
              v-if="props.showRgb"
              class="grid grid-cols-3 gap-1.5"
            >
              <color-field-root
                v-for="channel in ['red', 'green', 'blue'] as const"
                :key="channel"
                color-space="rgb"
                :channel="channel"
                :model-value="normalizedHex"
                :disabled="props.disabled"
                @update:model-value="handleUpdateColor"
              >
                <label class="flex flex-col items-center gap-1">
                  <color-field-input
                    class="border-border-200 bg-surface-50 text-fg ios-field-text focus:border-primary focus:ring-1 focus:ring-primary h-(--ui-control-h-xs) w-full rounded-(--ui-input-radius) border px-1.5 text-center font-mono text-xs tabular-nums outline-none"
                  />
                  <span class="text-fg-500 text-[10px] font-semibold uppercase">
                    {{ channel[0] }}
                  </span>
                </label>
              </color-field-root>
            </div>

            <color-swatch-picker-root
              v-if="props.presets.length > 0"
              class="border-border-100 flex flex-wrap gap-1.5 border-t pt-2.5"
              :model-value="normalizedHex"
              @update:model-value="handleUpdateColor"
            >
              <color-swatch-picker-item
                v-for="preset in props.presets"
                :key="preset"
                :value="preset"
                class="focus-visible:ring-primary relative flex size-(--ui-control-h-xs) cursor-pointer items-center justify-center rounded-md transition-colors hover:border-primary data-disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:outline-none"
              >
                <color-swatch-picker-item-swatch
                  class="border-border-200 size-full rounded-md border bg-(--reka-color-swatch-color)"
                  :label="colorName(preset)"
                />
                <tact-icon
                  v-if="normalizedHex.toLowerCase() === preset.toLowerCase()"
                  class="pointer-events-none absolute rounded-xs bg-surface p-0.5 text-fg"
                  :icon="Check"
                  :size="12"
                />
              </color-swatch-picker-item>
            </color-swatch-picker-root>
          </div>
        </popover-content>
      </popover-portal>
    </popover-root>
  </div>
</template>
