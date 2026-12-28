<script setup lang="ts">
import { converter, formatHex, type Oklch } from "culori"
import { ref, watch } from "vue"
import { RotateCcw } from "@lucide/vue"
import { TactButton } from "../../../../src"
import type { ThemeStudioDraft, useThemeStudioDraft } from "../../themeStudio/draft"
import RangeSetting from "../RangeSetting.vue"

type Editor = ReturnType<typeof useThemeStudioDraft>

const props = defineProps<{ editor: Editor }>()

const toOklch = converter("oklch")

const hueShift = ref(0)
const chromaScale = ref(1)
const lightnessShift = ref(0)

interface ColorCheckpoint {
  accent: string
  colors: Record<string, string>
  darkColors: Record<string, string>
}

const checkpoint = ref<ColorCheckpoint | null>(null)
let before: ThemeStudioDraft | null = null

const QUICK_PRESETS = [
  { label: "Muted", h: 0, c: 0.6, l: 0 },
  { label: "Vibrant", h: 0, c: 1.35, l: 0 },
  { label: "Hue +60°", h: 60, c: 1, l: 0 },
  { label: "Hue -60°", h: -60, c: 1, l: 0 },
  { label: "Invert", h: 180, c: 1, l: 0 },
  { label: "Gray", h: 0, c: 0, l: 0 }
] as const

const shiftHex = (hex: string, hDelta: number, cScale: number, lDelta: number): string => {
  const parsed = toOklch(hex)
  if (!parsed) return hex
  const next: Oklch = {
    mode: "oklch",
    l: Math.min(0.95, Math.max(0.12, parsed.l + lDelta)),
    c: Math.min(0.37, Math.max(0, (parsed.c ?? 0) * cScale)),
    h: parsed.h !== undefined ? (((parsed.h + hDelta) % 360) + 360) % 360 : undefined
  }
  return formatHex(next) ?? hex
}

const ensureCheckpoint = (): ColorCheckpoint => {
  if (!checkpoint.value) {
    const t = props.editor.theme.value
    before = props.editor.draft.value
    checkpoint.value = {
      accent: t.accent,
      colors: { ...t.colors },
      darkColors: { ...t.darkColors }
    }
  }
  return checkpoint.value
}

const applyShift = (h = hueShift.value, c = chromaScale.value, l = lightnessShift.value) => {
  const base = ensureCheckpoint()
  props.editor.beginGesture()
  props.editor.set(["accent"], shiftHex(base.accent, h, c, l))
  for (const [key, val] of Object.entries(base.colors)) {
    props.editor.set(["colors", key], shiftHex(val, h, c, l))
  }
  for (const [key, val] of Object.entries(base.darkColors)) {
    props.editor.set(["darkColors", key], shiftHex(val, h, c, l))
  }
  props.editor.endGesture()
}

const handlePreset = (preset: (typeof QUICK_PRESETS)[number]) => {
  hueShift.value = preset.h
  chromaScale.value = preset.c
  lightnessShift.value = preset.l
  applyShift(preset.h, preset.c, preset.l)
}

const handleReset = () => {
  if (before) {
    // Back to what was set before, without writing down the colors of the preset
    const { accent, colors, darkColors } = before.overrides
    const { draft } = props.editor
    props.editor.replace({
      ...draft.value,
      overrides: { ...draft.value.overrides, accent, colors, darkColors }
    })
    before = null
  }
  hueShift.value = 0
  chromaScale.value = 1
  lightnessShift.value = 0
  checkpoint.value = null
}

watch(
  () => props.editor.draft.value.basePreset,
  () => {
    hueShift.value = 0
    chromaScale.value = 1
    lightnessShift.value = 0
    checkpoint.value = null
    before = null
  }
)
</script>

<template>
  <div class="space-y-3">
    <range-setting
      label="Hue shift"
      :model-value="hueShift"
      :min="-180"
      :max="180"
      :step="5"
      unit="°"
      @update:model-value="
        (val) => {
          hueShift = val
          applyShift()
        }
      "
    />
    <range-setting
      label="Chroma"
      :model-value="chromaScale"
      :min="0"
      :max="1.6"
      :step="0.05"
      unit="×"
      @update:model-value="
        (val) => {
          chromaScale = val
          applyShift()
        }
      "
    />
    <range-setting
      label="Lightness"
      :model-value="lightnessShift"
      :min="-0.12"
      :max="0.12"
      :step="0.01"
      @update:model-value="
        (val) => {
          lightnessShift = val
          applyShift()
        }
      "
    />
    <div class="flex flex-wrap items-center gap-1 pt-1">
      <tact-button
        v-for="preset in QUICK_PRESETS"
        :key="preset.label"
        size="xs"
        color="neutral"
        variant="outline"
        @click="() => handlePreset(preset)"
      >
        {{ preset.label }}
      </tact-button>
      <tact-button
        v-if="hueShift !== 0 || chromaScale !== 1 || lightnessShift !== 0"
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="RotateCcw"
        aria-label="Reset color shift"
        title="Reset color shift"
        @click="handleReset"
      />
    </div>
  </div>
</template>
