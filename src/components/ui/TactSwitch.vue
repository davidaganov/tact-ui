<script setup lang="ts">
import { computed, onMounted, ref, useAttrs, useId, useSlots } from "vue"
import { SwitchRoot, SwitchThumb } from "reka-ui"
import { useDevicePixelRatio } from "@vueuse/core"
import { useFormControl } from "../../composables/useFormControl"
import { useUiKitConfig } from "../../composables/useUiKitConfig"
import { useUiParts } from "../../composables/useUiParts"
import type { SwitchSize, UiParts } from "../../types"

defineOptions({ inheritAttrs: false })

const SWITCH_SIZE_MAP: Record<SwitchSize, { heightVar: string; label: string }> = {
  sm: { heightVar: "calc(var(--ui-control-h-xxs) - 4px)", label: "text-xs" },
  md: { heightVar: "var(--ui-control-h-xxs)", label: "text-body-sm" },
  lg: { heightVar: "var(--ui-control-h-xs)", label: "text-body-md" }
}

const props = withDefaults(
  defineProps<{
    ui?: UiParts<"Switch">
    id?: string
    size?: SwitchSize
    disabled?: boolean
    label?: string
    class?: string
  }>(),
  {
    ui: undefined,
    id: undefined,
    size: undefined,
    disabled: false,
    label: undefined,
    class: undefined
  }
)
const { components } = useUiKitConfig()
const part = useUiParts("Switch", props)
const resolvedSize = computed<SwitchSize>(() => props.size ?? components.value.Switch?.size ?? "md")
const sizeConfig = computed(() => SWITCH_SIZE_MAP[resolvedSize.value])

const model = defineModel<boolean>({ default: false })
const generatedId = useId()
const { controlId, labelId, fieldAttrs } = useFormControl(model, { id: () => props.id })
const resolvedId = computed(() => controlId.value ?? generatedId)

const slots = useSlots()
const textId = useId()
// Reka UI names the switch after the label of the field alone, the text next to it would be lost
const nameAttrs = () =>
  labelId.value && (props.label || slots.default)
    ? { "aria-labelledby": `${labelId.value} ${textId}` }
    : {}

const { pixelRatio } = useDevicePixelRatio()
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

// Snap the shared inset to whole device pixels so opposite edges never round in different directions.
const switchInset = computed(() => {
  if (
    !mounted.value ||
    typeof CSS === "undefined" ||
    !CSS.supports("padding", "round(nearest, 2px, 1px)")
  )
    return "2px"
  return `round(nearest, 2px, ${1 / pixelRatio.value}px)`
})

const attrs = useAttrs()
// `aria-label` and similar describe the switch itself, the rest belongs to the wrapper
const pickAttrs = (isForSwitch: boolean) =>
  Object.fromEntries(
    Object.entries(attrs).filter(([name]) => name.startsWith("aria-") === isForSwitch)
  )
</script>

<template>
  <div
    v-bind="pickAttrs(false)"
    :class="part('root', 'inline-flex items-center gap-2.5')"
  >
    <switch-root
      v-bind="{ ...pickAttrs(true), ...fieldAttrs, ...nameAttrs() }"
      :id="resolvedId"
      v-model="model"
      :disabled="props.disabled"
      :style="{
        '--sw-inset': switchInset,
        '--sw-h': sizeConfig.heightVar,
        height: 'var(--sw-h)',
        width: 'calc(2 * var(--sw-h) - 2 * var(--sw-inset))',
        padding: 'var(--sw-inset)'
      }"
      :class="
        part(
          'track',
          'peer inline-flex shrink-0 cursor-pointer items-center rounded-(--ui-radius-control) bg-border-200 enabled:hover:bg-border-300 transition-colors duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-surface focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=checked]:enabled:hover:bg-primary/85',
          props.class
        )
      "
    >
      <switch-thumb
        :style="{ borderRadius: 'max(0px, calc(var(--ui-radius-control) - var(--sw-inset)))' }"
        :class="
          part(
            'thumb',
            'pointer-events-none block h-full aspect-square bg-surface transition-[inset-inline-start] duration-fast relative start-0 data-[state=checked]:start-1/2'
          )
        "
      />
    </switch-root>

    <label
      v-if="props.label || $slots.default"
      :id="labelId && textId"
      :class="
        part(
          'label',
          `cursor-pointer select-none ${sizeConfig.label} text-fg peer-disabled:cursor-not-allowed peer-disabled:opacity-50`
        )
      "
      :for="resolvedId"
    >
      <slot>{{ props.label }}</slot>
    </label>
  </div>
</template>
