<script setup lang="ts">
import { Moon, Palette, RotateCcw, Sun } from "@lucide/vue"
import { UiButton, UiColorPicker, UiIcon, useTheme } from "../../../src"

interface AccentPreset {
  id: string
  label: string
  hex: string
}

const ACCENT_PRESETS: AccentPreset[] = [
  { id: "violet", label: "Violet", hex: "#7251b5" },
  { id: "blue", label: "Blue", hex: "#2563eb" },
  { id: "emerald", label: "Emerald", hex: "#059669" },
  { id: "rose", label: "Rose", hex: "#e11d48" },
  { id: "amber", label: "Amber", hex: "#d97706" },
  { id: "slate", label: "Slate", hex: "#475569" }
]

const { isDark, accent, defaultAccent, toggleTheme, setAccent, resetAccent } = useTheme({
  storageKey: false
})
</script>

<template>
  <div class="flex flex-wrap items-center gap-2.5">
    <div
      class="border-border-200 bg-surface flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5"
    >
      <ui-icon
        class="text-fg-400 mr-0.5"
        :icon="Palette"
        :size="15"
      />
      <button
        v-for="preset in ACCENT_PRESETS"
        :key="preset.id"
        type="button"
        class="size-5 cursor-pointer rounded-full transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none"
        :class="
          accent.toLowerCase() === preset.hex.toLowerCase()
            ? 'ring-fg-900 ring-offset-surface ring-2 ring-offset-2'
            : ''
        "
        :style="{ backgroundColor: preset.hex }"
        :title="preset.label"
        :aria-label="`Accent color: ${preset.label}`"
        @click="(event) => setAccent(preset.hex, event)"
      />
      <ui-color-picker
        v-model="accent"
        align="end"
        show-rgb
      >
        <template #trigger>
          <button
            type="button"
            class="border-border-200 focus-visible:ring-primary relative ml-0.5 inline-flex size-5 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none"
            title="Custom accent color"
            aria-label="Custom accent color"
          >
            <span
              class="size-full rounded-full"
              :style="{
                background:
                  'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ec4899, #ef4444)'
              }"
            />
          </button>
        </template>
      </ui-color-picker>
    </div>

    <ui-button
      variant="outline"
      size="sm"
      :prepend-icon="isDark ? Sun : Moon"
      @click="toggleTheme"
    >
      {{ isDark ? "Light" : "Dark" }}
    </ui-button>

    <ui-button
      v-if="accent.toLowerCase() !== defaultAccent.toLowerCase()"
      variant="ghost"
      size="sm"
      :icon="RotateCcw"
      title="Reset accent color"
      aria-label="Reset accent color"
      @click="resetAccent"
    />
  </div>
</template>
