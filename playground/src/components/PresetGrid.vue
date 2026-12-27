<script setup lang="ts">
import { computed } from "vue"
import { Check } from "@lucide/vue"
import { TactIcon, type UiPreset, uiPresets } from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { BUILTIN_PRESET_GROUPS } from "../themeStudio/curatedThemes"

const props = defineProps<{ active: UiPreset }>()
const emit = defineEmits<{ select: [preset: UiPreset] }>()
const { t } = usePlaygroundI18n()

const groups = computed(() => [
  {
    key: "ours" as const,
    label: t.value.themes.inspector.presetGroups.ours,
    presets: BUILTIN_PRESET_GROUPS.ours
  },
  {
    key: "satire" as const,
    label: t.value.themes.inspector.presetGroups.satire,
    presets: BUILTIN_PRESET_GROUPS.satire
  }
])

const handleSelect = (preset: UiPreset) => {
  emit("select", preset)
}
</script>

<template>
  <div class="space-y-3">
    <div
      v-for="group in groups"
      :key="group.key"
      class="space-y-1.5"
    >
      <div class="text-fg-500 px-0.5 text-[11px] font-medium">
        {{ group.label }}
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button
          v-for="key in group.presets"
          :key="key"
          type="button"
          class="group bg-surface min-w-0 cursor-pointer rounded-md border p-1.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          :class="
            props.active === key
              ? 'border-primary bg-primary-50/60 text-primary-500 ring-primary/40 ring-1'
              : 'border-border-200 text-fg-700 hover:border-border-400 hover:bg-surface-50'
          "
          :aria-pressed="props.active === key"
          @click="() => handleSelect(key)"
        >
          <span
            class="preset-tile"
            :data-preset="key"
            :style="{ '--swatch': uiPresets[key].accent }"
            aria-hidden="true"
          >
            <span class="mini-panel">
              <span class="mini-title" />
              <span class="mini-line" />
              <span class="mini-cta" />
            </span>
          </span>
          <span
            class="flex items-center justify-between px-2 pt-1.5 pb-0.5 text-xs font-medium capitalize"
          >
            <span class="truncate">{{ key }}</span>
            <tact-icon
              v-if="props.active === key"
              :icon="Check"
              :size="14"
            />
          </span>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.preset-tile {
  display: grid;
  place-items: center;
  height: 56px;
  border-radius: max(0px, calc(var(--ui-radius-md) - 4px));
  background: color-mix(in srgb, var(--swatch) 8%, var(--ui-surface-100));
}

.mini-panel {
  display: grid;
  gap: 4px;
  width: 72%;
  max-width: 104px;
  background: var(--ui-surface);
  padding: 6px;
  border-radius: 5px;
  border: 1px solid var(--ui-border-200);
}

.mini-title,
.mini-line,
.mini-cta {
  display: block;
  border-radius: 2px;
}

.mini-title {
  width: 48%;
  height: 4px;
  background: var(--ui-fg-700);
}

.mini-line {
  width: 82%;
  height: 3px;
  background: var(--ui-border-400);
}

.mini-cta {
  width: 38%;
  height: 8px;
  background: var(--swatch);
  margin-top: 2px;
}

[data-preset="soft"] .mini-panel {
  box-shadow: var(--ui-shadow-2);
  border-color: transparent;
  border-radius: 10px;
}

[data-preset="soft"] .mini-cta,
[data-preset="glass"] .mini-cta {
  border-radius: 999px;
}

[data-preset="terminal"] .mini-panel,
[data-preset="terminal"] .mini-cta {
  border-radius: 0;
}

[data-preset="glass"] .mini-panel {
  background: color-mix(in srgb, var(--ui-surface) 72%, transparent);
  border-color: color-mix(in srgb, var(--ui-fg) 16%, transparent);
  border-radius: 10px;
  box-shadow: var(--ui-shadow-1);
}

[data-preset="bold"] .mini-panel {
  border: 2px solid var(--ui-fg-900);
  box-shadow: 2px 2px 0 var(--ui-fg-900);
}

[data-preset="native"] .mini-panel {
  border-color: transparent;
  border-radius: 12px;
  box-shadow: var(--ui-shadow-1);
}

[data-preset="native"] .mini-cta {
  border-radius: 999px;
}

[data-preset="luxury"] .mini-panel {
  border-radius: 3px;
  background: var(--ui-surface-100);
  border-color: color-mix(in srgb, var(--swatch) 45%, var(--ui-border-200));
  box-shadow: var(--ui-shadow-1);
}

[data-preset="cockpit"] .mini-panel {
  border-radius: 3px;
  background: var(--ui-surface-100);
  gap: 3px;
}

.preset-tile[data-preset="win95"] {
  background: #008080;
}

[data-preset="win95"] .mini-panel,
[data-preset="win95"] .mini-cta {
  border-radius: 0;
}

[data-preset="win95"] .mini-panel {
  background: #d4d0c8;
  border: 1px solid #000000;
  box-shadow:
    inset 2px 2px 0 #ffffff,
    inset -2px -2px 0 #808080;
}

[data-preset="win95"] .mini-title {
  width: 100%;
  height: 6px;
  border-radius: 0;
  background: #000080;
}

[data-preset="win95"] .mini-line {
  background: #ffffff;
  height: 5px;
  border: 1px solid #808080;
}

[data-preset="win95"] .mini-cta {
  background: #d4d0c8;
  border: 1px solid #000000;
  box-shadow:
    inset 1px 1px 0 #ffffff,
    inset -1px -1px 0 #808080;
}

.preset-tile[data-preset="web3"] {
  background:
    linear-gradient(rgb(34 211 238 / 0.16) 1px, transparent 1px) 0 0 / 9px 9px,
    linear-gradient(90deg, rgb(34 211 238 / 0.16) 1px, transparent 1px) 0 0 / 9px 9px,
    color-mix(in srgb, var(--swatch) 14%, var(--ui-surface-100));
}

[data-preset="web3"] .mini-panel {
  border-color: rgb(14 116 144 / 0.55);
  border-radius: 10px;
  box-shadow: 0 4px 14px rgb(14 116 144 / 0.25);
}

[data-preset="web3"] .mini-cta {
  border-radius: 999px;
}

.preset-tile[data-preset="neuroslop"] {
  background:
    radial-gradient(ellipse 80% 70% at 15% 15%, rgb(124 58 237 / 0.34), transparent 68%),
    radial-gradient(ellipse 70% 65% at 88% 20%, rgb(192 38 211 / 0.32), transparent 65%),
    radial-gradient(ellipse 75% 70% at 52% 95%, rgb(6 182 212 / 0.28), transparent 70%),
    var(--ui-surface-100);
}

[data-preset="neuroslop"] .mini-panel {
  background: color-mix(in srgb, var(--ui-surface) 64%, transparent);
  border-color: rgb(124 58 237 / 0.36);
  border-radius: 12px;
  box-shadow: 0 6px 18px rgb(124 58 237 / 0.24);
}

[data-preset="neuroslop"] .mini-cta {
  width: 48%;
  border-radius: 999px;
  background: linear-gradient(90deg, #7c3aed, #c026d3, #06b6d4);
}
</style>
