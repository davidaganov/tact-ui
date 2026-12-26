<script setup lang="ts">
import { Check } from "@lucide/vue"
import { TactIcon, type UiPreset, uiPresets } from "../../../src"

const props = defineProps<{ active: UiPreset }>()
const emit = defineEmits<{ select: [preset: UiPreset] }>()

const handleSelect = (preset: UiPreset) => {
  emit("select", preset)
}
</script>

<template>
  <div class="grid grid-cols-2 gap-2">
    <button
      v-for="(item, key) in uiPresets"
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
        :style="{ '--swatch': item.accent }"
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
</style>
