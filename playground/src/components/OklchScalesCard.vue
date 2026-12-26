<script setup lang="ts">
import { computed } from "vue"
import {
  accentForeground,
  colorScale,
  colorSteps,
  semanticColors,
  TactCard,
  TactScrollBlock,
  type UiTheme,
  useToast
} from "../../../src"
import { autoDarkTone, darkDefaults } from "../../../src/lib/design"
import { hues } from "../../../src/lib/theme"
import { usePlaygroundI18n } from "../i18n"

const props = defineProps<{ theme: UiTheme; dark: boolean }>()
const toast = useToast()
const { t } = usePlaygroundI18n()

const colors = computed<Record<string, string>>(() => ({
  primary: props.theme.accent,
  ...semanticColors,
  ...props.theme.colors
}))

const night = computed<Record<string, string>>(() => ({
  ...colors.value,
  ...darkDefaults,
  primary: autoDarkTone(props.theme.accent),
  ...props.theme.colors,
  ...props.theme.darkColors
}))

const palettes = computed(() =>
  Object.entries({ ...colors.value, neutral: hues[props.theme.neutral] }).map(([key, hex]) => {
    const shades = colorScale(props.dark ? (night.value[key] ?? hex) : hex, props.theme.saturation)
    return { key, shades: props.dark && key !== "neutral" ? shades.reverse() : shades }
  })
)

const copy = async (value: string) => {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(`Copied ${value}`)
  } catch {
    toast.info(value)
  }
}
</script>

<template>
  <tact-card class="space-y-4">
    <div class="flex flex-wrap items-baseline justify-between gap-2">
      <h2 class="text-h5 text-fg-900 font-semibold">{{ t.themes.stage.oklchScales }}</h2>
      <p class="text-fg-500 text-xs">{{ t.themes.stage.oklchHint }}</p>
    </div>

    <tact-scroll-block
      orientation="horizontal"
      class="w-full"
    >
      <div class="min-w-[520px] space-y-2">
        <div
          v-for="row in palettes"
          :key="row.key"
          class="flex items-center gap-1"
        >
          <span
            class="text-fg-700 w-24 truncate text-xs font-medium capitalize"
            :title="row.key"
          >
            {{ row.key }}
          </span>
          <button
            v-for="(hex, i) in row.shades"
            :key="i"
            type="button"
            :aria-label="row.key + ' ' + colorSteps[i] + ' ' + hex"
            :title="hex"
            class="hover:ring-fg/40 h-10 flex-1 cursor-pointer rounded-md font-mono text-[11px] tabular-nums transition-shadow hover:ring-2 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            :style="{ background: hex, color: accentForeground(hex) }"
            @click="
              copy(
                $event.shiftKey ? 'var(--ui-palette-' + row.key + '-' + colorSteps[i] + ')' : hex
              )
            "
          >
            {{ colorSteps[i] }}
          </button>
        </div>
      </div>
    </tact-scroll-block>
  </tact-card>
</template>
