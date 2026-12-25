<script setup lang="ts">
import { computed, ref } from "vue"
import {
  ColorAreaArea,
  ColorAreaRoot,
  ColorAreaThumb,
  ColorFieldInput,
  ColorFieldRoot,
  ColorSliderRoot,
  ColorSliderThumb,
  ColorSliderTrack,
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
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import { initFocusModality, preventPointerCloseAutoFocus } from "../../lib/focusModality"
import type { InputSize, UiParts } from "../../types"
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

const { components, messages } = useUiKitConfig()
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

const open = ref(false)
const normalizedHex = computed(() => modelValue.value || "#7251b5")
const swatchRadius = computed(
  () => `max(0px, calc(var(--ui-input-radius) - var(${INSET_VAR[props.size]})))`
)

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
            type="button"
            :class="
              part(
                'trigger',
                'border-border-200 bg-surface text-fg hover:border-border-300 focus-visible:ring-primary inline-flex cursor-pointer items-center gap-2.5 rounded-(--ui-input-radius) border font-medium transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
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
              'border-border-200 bg-surface shadow-3 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0 data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95 z-(--ui-z-popover) w-64 rounded-xl border p-3.5 outline-none'
            )
          "
          :side="props.side"
          :align="props.align ?? components.ColorPicker?.align ?? 'start'"
          :side-offset="8"
          :collision-padding="12"
          @close-auto-focus="preventPointerCloseAutoFocus"
        >
          <div class="flex flex-col gap-3">
            <color-area-root
              v-slot="{ style }"
              color-space="hsb"
              x-channel="saturation"
              y-channel="brightness"
              :model-value="normalizedHex"
              :disabled="props.disabled"
              @update:model-value="handleUpdateColor"
            >
              <color-area-area
                class="border-border-200 relative h-36 w-full cursor-crosshair overflow-hidden rounded-lg border data-disabled:cursor-not-allowed"
                :style="style"
              >
                <color-area-thumb
                  class="block size-4 cursor-grab rounded-full border-2 border-white shadow-md ring-1 ring-black/25 active:cursor-grabbing data-disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                  :style="{ backgroundColor: normalizedHex }"
                />
              </color-area-area>
            </color-area-root>

            <color-slider-root
              class="relative flex h-4 w-full touch-none items-center select-none"
              color-space="hsb"
              channel="hue"
              :model-value="normalizedHex"
              :disabled="props.disabled"
              @update:model-value="handleUpdateColor"
            >
              <color-slider-track
                class="border-border-200 relative h-2.5 w-full cursor-pointer rounded-full border data-disabled:cursor-not-allowed"
              />
              <color-slider-thumb
                class="block size-4 cursor-grab rounded-full border-2 border-white shadow-md ring-1 ring-black/25 active:cursor-grabbing data-disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              />
            </color-slider-root>

            <div class="flex items-center gap-2">
              <color-swatch
                class="border-border-200 size-8 shrink-0 rounded-md border bg-(--reka-color-swatch-color)"
                :color="normalizedHex"
              />
              <color-field-root
                class="flex-1"
                :model-value="normalizedHex"
                :disabled="props.disabled"
                @update:model-value="handleUpdateColor"
              >
                <color-field-input
                  class="border-border-200 bg-surface-50 text-fg ios-field-text focus:border-primary h-8 w-full rounded-md border px-2.5 font-mono text-xs uppercase outline-none"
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
                    class="border-border-200 bg-surface-50 text-fg ios-field-text focus:border-primary h-7 w-full rounded-md border px-1.5 text-center font-mono text-xs tabular-nums outline-none"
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
                class="focus-visible:ring-primary relative flex size-6 cursor-pointer items-center justify-center rounded-md transition-transform hover:scale-110 data-disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:outline-none"
              >
                <color-swatch-picker-item-swatch
                  class="border-border-200 size-full rounded-md border bg-(--reka-color-swatch-color)"
                />
                <tact-icon
                  v-if="normalizedHex.toLowerCase() === preset.toLowerCase()"
                  class="pointer-events-none absolute text-white drop-shadow"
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
