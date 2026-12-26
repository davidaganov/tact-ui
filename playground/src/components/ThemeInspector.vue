<script setup lang="ts">
import { computed, ref } from "vue"
import { DialogTitle } from "reka-ui"
import { Plus, Trash2 } from "@lucide/vue"
import {
  accentForeground,
  colorScale,
  contrastRatio,
  fontPresets,
  motionPresets,
  semanticColors,
  TactButton,
  TactCard,
  TactCollapse,
  TactColorPicker,
  TactDialog,
  TactInput,
  TactScrollBlock,
  TactSelect,
  TactSwitch,
  TactTabStrip,
  type ThemeAuditIssue,
  type UiPreset,
  type UiTheme
} from "../../../src"
import { autoDarkTone, darkDefaults, validHex } from "../../../src/lib/design"
import { hues } from "../../../src/lib/theme"
import { usePlaygroundI18n } from "../i18n"
import type { ThemeTab } from "../navigation"
import { optionsFor } from "../options"
import InspectorAuditHints from "./InspectorAuditHints.vue"
import PresetGrid from "./PresetGrid.vue"
import RangeSetting from "./RangeSetting.vue"

export interface SavedThemeEntry {
  name: string
  theme: UiTheme
}

const props = defineProps<{
  tab: Exclude<ThemeTab, "tokens">
  saved: readonly SavedThemeEntry[]
  issues: readonly ThemeAuditIssue[]
}>()

const emit = defineEmits<{
  "select-preset": [preset: UiPreset]
  "load-saved": [entry: SavedThemeEntry]
  "compare-saved": [entry: SavedThemeEntry]
  "remove-saved": [entry: SavedThemeEntry]
}>()

const theme = defineModel<UiTheme>({ required: true })
const { t } = usePlaygroundI18n()

const NEUTRALS = ["gray", "zinc", "slate", "stone", "sand", "midnight"] as const
const SHAPES = ["button", "card", "input", "dialog", "avatar", "badge", "dropdown"] as const

const presetView = ref<"builtin" | "saved">("builtin")
const activeRole = ref("primary")
const customColorName = ref("")
const customColorError = ref("")
const shapeOverridesOpen = ref(false)
const motionDialogOpen = ref(false)

const colors = computed<Record<string, string>>(() => ({
  primary: theme.value.accent,
  ...semanticColors,
  ...theme.value.colors
}))

const night = computed<Record<string, string>>(() => ({
  ...colors.value,
  ...darkDefaults,
  primary: autoDarkTone(theme.value.accent),
  ...theme.value.colors,
  ...theme.value.darkColors
}))

const contrastReports = computed(() =>
  [false, true].map((dark) => {
    const hex = (dark ? night : colors).value[activeRole.value]
    const shades = colorScale(hex, theme.value.saturation)
    return {
      mode: dark ? t.value.themes.inspector.dark : t.value.themes.inspector.light,
      solid: contrastRatio(hex, accentForeground(hex)).toFixed(2),
      soft: contrastRatio(shades[dark ? 2 : 7], shades[dark ? 10 : 0]).toFixed(2)
    }
  })
)

const primaryContrastIssues = computed(() =>
  props.issues.filter((i) => i.category === "contrast" && i.role === "primary")
)
const activeRoleContrastIssues = computed(() =>
  props.issues.filter((i) => i.category === "contrast" && i.role === activeRole.value)
)
const radiusIssues = computed(() => props.issues.filter((i) => i.category === "radius"))
const spacingIssues = computed(() => props.issues.filter((i) => i.category === "spacing"))
const typographyIssues = computed(() => props.issues.filter((i) => i.category === "typography"))
const surfaceIssues = computed(() => props.issues.filter((i) => i.category === "surface"))

const updateRoleColor = (hex: string, dark: boolean) => {
  if (!validHex(hex)) return
  if (dark) theme.value.darkColors[activeRole.value] = hex
  else if (activeRole.value === "primary") theme.value.accent = hex
  else theme.value.colors[activeRole.value] = hex
}

const addCustomColor = () => {
  const key = customColorName.value.trim().toLowerCase()
  if (
    !/^[a-z][a-z0-9-]{0,30}$/.test(key) ||
    key in colors.value ||
    ["neutral", "bg", "fg", "surface", "gray", "border"].includes(key) ||
    Object.keys(theme.value.colors).length >= 30
  ) {
    customColorError.value = t.value.themes.inspector.uniqueSlugError
    return
  }
  theme.value.colors[key] = colors.value[activeRole.value]
  activeRole.value = key
  customColorName.value = ""
  customColorError.value = ""
}

const removeCustomColor = () => {
  delete theme.value.colors[activeRole.value]
  delete theme.value.darkColors[activeRole.value]
  activeRole.value = "primary"
}
</script>

<template>
  <tact-card
    :padding="false"
    class="isolate overflow-clip lg:sticky lg:top-20"
  >
    <tact-scroll-block
      class="lg:max-h-[calc(100vh-6rem)]"
      viewport-class="p-(--ui-card-padding)"
    >
      <div class="space-y-4">
        <template v-if="props.tab === 'overview'">
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-body-sm text-fg-900 font-semibold">
                {{ t.themes.inspector.presets }}
              </h2>
              <tact-tab-strip
                v-if="props.saved.length"
                v-model="presetView"
                rounded="sm"
                :options="[
                  { value: 'builtin', label: t.themes.inspector.builtin },
                  { value: 'saved', label: `${t.themes.inspector.saved} (${props.saved.length})` }
                ]"
              />
            </div>

            <preset-grid
              v-if="presetView === 'builtin' || !props.saved.length"
              :active="theme.preset"
              @select="(preset) => emit('select-preset', preset)"
            />

            <div
              v-else
              class="space-y-1.5"
            >
              <div
                v-for="entry in props.saved"
                :key="entry.name"
                class="border-border-200 bg-surface-50 flex items-center justify-between gap-1 rounded-lg border p-1.5"
              >
                <tact-button
                  size="xs"
                  variant="ghost"
                  color="neutral"
                  class="min-w-0 flex-1 justify-start"
                  @click="() => emit('load-saved', entry)"
                >
                  <span
                    class="size-2.5 shrink-0 rounded-full"
                    :style="{ background: entry.theme.accent }"
                  />
                  <span class="truncate">{{ entry.name }}</span>
                </tact-button>
                <tact-button
                  size="xs"
                  variant="ghost"
                  @click="() => emit('compare-saved', entry)"
                >
                  {{ t.themes.actions.compare }}
                </tact-button>
                <tact-button
                  size="xs"
                  variant="ghost"
                  color="danger"
                  :icon="Trash2"
                  :aria-label="entry.name"
                  @click="() => emit('remove-saved', entry)"
                />
              </div>
            </div>
          </div>

          <div class="border-border-100 space-y-4 border-t pt-4">
            <div class="flex flex-wrap items-end justify-between gap-3">
              <tact-color-picker
                v-model="theme.accent"
                size="sm"
                :label="t.themes.inspector.accent"
                show-rgb
                align="start"
              />

              <div class="space-y-1.5">
                <span class="text-body-sm text-fg-700 block font-medium">
                  {{ t.themes.inspector.neutral }}
                </span>
                <div class="flex items-center gap-1.5 py-1.5">
                  <button
                    v-for="n in NEUTRALS"
                    :key="n"
                    type="button"
                    class="size-5 cursor-pointer rounded-full transition-shadow focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:outline-none"
                    :class="
                      theme.neutral === n
                        ? 'ring-fg-900 ring-offset-surface ring-2 ring-offset-2'
                        : 'hover:ring-fg-400/50 hover:ring-2 hover:ring-offset-1'
                    "
                    :style="{ background: hues[n] }"
                    :title="n"
                    :aria-label="`${t.themes.inspector.neutral}: ${n}`"
                    @click="theme.neutral = n"
                  />
                </div>
              </div>
            </div>

            <inspector-audit-hints :issues="primaryContrastIssues" />

            <div class="space-y-1.5">
              <span class="text-body-sm text-fg-700 block font-medium">
                {{ t.themes.inspector.density }}
              </span>
              <tact-tab-strip
                v-model="theme.density"
                full-width
                rounded="sm"
                :options="[
                  { value: 'compact', label: t.themes.inspector.compact },
                  { value: 'normal', label: t.themes.inspector.normal },
                  { value: 'comfortable', label: t.themes.inspector.comfort }
                ]"
              />
              <inspector-audit-hints :issues="spacingIssues" />
            </div>

            <div class="space-y-1.5">
              <span class="text-body-sm text-fg-700 block font-medium">
                {{ t.themes.inspector.elevation }}
              </span>
              <tact-tab-strip
                v-model="theme.elevation"
                full-width
                rounded="sm"
                :options="[
                  { value: 'flat', label: t.themes.inspector.flat },
                  { value: 'subtle', label: t.themes.inspector.subtle },
                  { value: 'raised', label: t.themes.inspector.raised }
                ]"
              />
            </div>

            <div class="space-y-1.5">
              <span class="text-body-sm text-fg-700 block font-medium">
                {{ t.themes.inspector.radius }}
              </span>
              <tact-tab-strip
                v-model="theme.radius"
                full-width
                rounded="sm"
                :options="[
                  { value: 'none', label: '0' },
                  { value: 'sm', label: 'SM' },
                  { value: 'md', label: 'MD' },
                  { value: 'lg', label: 'LG' },
                  { value: 'xl', label: 'XL' },
                  { value: 'full', label: 'Pill' }
                ]"
              />
              <inspector-audit-hints :issues="radiusIssues" />
            </div>
          </div>
        </template>

        <template v-else-if="props.tab === 'colors'">
          <tact-select
            v-model="activeRole"
            :options="optionsFor(Object.keys(colors))"
            :label="t.themes.inspector.colorRole"
            width="w-full"
          />

          <div class="grid grid-cols-2 gap-3">
            <tact-color-picker
              :model-value="colors[activeRole]"
              :label="t.themes.inspector.light"
              @update:model-value="updateRoleColor($event, false)"
            />
            <tact-color-picker
              :model-value="night[activeRole]"
              :label="t.themes.inspector.dark"
              @update:model-value="updateRoleColor($event, true)"
            />
          </div>

          <range-setting
            v-model="theme.saturation"
            :label="t.themes.inspector.paletteChroma"
            :min="0"
            :max="2"
            :step="0.05"
          />

          <div
            class="border-border-100 text-fg-500 space-y-1 border-t pt-3 font-mono text-xs tabular-nums"
          >
            <p
              v-for="report in contrastReports"
              :key="report.mode"
              class="flex items-center justify-between"
            >
              <span class="text-fg-700 font-sans font-medium">{{ report.mode }}</span>
              <span>Solid {{ report.solid }}:1 · Soft {{ report.soft }}:1</span>
            </p>
          </div>

          <inspector-audit-hints :issues="activeRoleContrastIssues" />

          <div class="border-border-100 space-y-2 border-t pt-3">
            <div class="flex items-end gap-2">
              <tact-input
                v-model="customColorName"
                size="sm"
                placeholder="brand"
                :label="t.themes.inspector.addCustomRole"
                :error="customColorError"
                class="min-w-0 flex-1"
                @keydown.enter="addCustomColor"
              />
              <tact-button
                size="sm"
                variant="soft"
                :icon="Plus"
                :aria-label="t.themes.inspector.addCustomRole"
                @click="addCustomColor"
              />
            </div>
            <div class="flex gap-2">
              <tact-button
                size="xs"
                variant="ghost"
                @click="delete theme.darkColors[activeRole]"
              >
                {{ t.themes.actions.resetDark }}
              </tact-button>
              <tact-button
                v-if="activeRole !== 'primary' && !Object.hasOwn(semanticColors, activeRole)"
                size="xs"
                color="danger"
                variant="ghost"
                @click="removeCustomColor"
              >
                {{ t.themes.actions.removeRole }}
              </tact-button>
            </div>
          </div>
        </template>

        <template v-else-if="props.tab === 'typography'">
          <tact-select
            v-model="theme.typography.preset"
            :label="t.themes.inspector.fontPair"
            width="w-full"
            min-width="0"
            :options="optionsFor(Object.keys(fontPresets))"
          />
          <range-setting
            v-model="theme.typography.scale"
            :label="t.themes.inspector.scale"
            :min="0.75"
            :max="1.5"
            :step="0.05"
          />
          <range-setting
            v-model="theme.typography.headingWeight"
            :label="t.themes.inspector.headingWeight"
            :min="300"
            :max="900"
            :step="50"
          />
          <range-setting
            v-model="theme.typography.bodyWeight"
            :label="t.themes.inspector.bodyWeight"
            :min="300"
            :max="800"
            :step="50"
          />
          <range-setting
            v-model="theme.typography.tracking"
            :label="t.themes.inspector.tracking"
            :min="-0.08"
            :max="0.12"
            :step="0.01"
          />
          <range-setting
            v-model="theme.typography.lineHeight"
            :label="t.themes.inspector.lineHeight"
            :min="1"
            :max="2"
            :step="0.05"
          />
          <div class="border-border-100 space-y-3 border-t pt-3">
            <tact-switch
              v-model="theme.typography.adaptive"
              :label="t.themes.inspector.responsiveHeadings"
            />
            <tact-switch
              v-model="theme.typography.tabular"
              :label="t.themes.inspector.tabularNumbers"
            />
          </div>

          <inspector-audit-hints :issues="typographyIssues" />
        </template>

        <template v-else-if="props.tab === 'surfaces'">
          <tact-select
            v-model="theme.background.style"
            :label="t.themes.inspector.background"
            width="w-full"
            min-width="0"
            :options="optionsFor(['solid', 'gradient', 'glow', 'dots', 'grid', 'noise'])"
          />
          <range-setting
            v-model="theme.background.intensity"
            :label="t.themes.inspector.backgroundIntensity"
            :min="0"
            :max="1"
            :step="0.01"
          />
          <tact-select
            v-model="theme.surface.style"
            :label="t.themes.inspector.surface"
            width="w-full"
            min-width="0"
            :options="
              optionsFor([
                'auto',
                'solid',
                'tinted',
                'glass',
                'outlined',
                'layered',
                'borderless',
                'contrast'
              ])
            "
          />
          <template v-if="theme.surface.style === 'glass'">
            <range-setting
              v-model="theme.surface.blur"
              :label="t.themes.inspector.blur"
              suffix="px"
              :min="0"
              :max="50"
              :step="1"
            />
            <range-setting
              v-model="theme.surface.opacity"
              :label="t.themes.inspector.opacity"
              :min="0"
              :max="1"
              :step="0.02"
            />
          </template>
          <template v-if="['auto', 'outlined', 'glass', 'contrast'].includes(theme.surface.style)">
            <div class="grid grid-cols-2 gap-3">
              <tact-select
                v-model="theme.surface.borderStyle"
                :label="t.themes.inspector.border"
                size="sm"
                width="w-full"
                min-width="0"
                :options="optionsFor(['solid', 'dashed', 'dotted'])"
              />
              <tact-select
                v-model="theme.surface.contrast"
                :label="t.themes.inspector.contrast"
                size="sm"
                width="w-full"
                min-width="0"
                :options="optionsFor(['subtle', 'strong'])"
              />
            </div>
            <range-setting
              v-model="theme.surface.borderWidth"
              :label="t.themes.inspector.borderWidth"
              suffix="px"
              :min="0"
              :max="5"
              :step="1"
            />
          </template>

          <inspector-audit-hints :issues="surfaceIssues" />

          <div class="border-border-100 space-y-3 border-t pt-3">
            <tact-select
              v-model="theme.icons.style"
              :label="t.themes.inspector.icons"
              width="w-full"
              min-width="0"
              :options="optionsFor(['outline', 'duotone'])"
            />
            <range-setting
              v-model="theme.icons.strokeWidth"
              :label="t.themes.inspector.iconStroke"
              :min="0.5"
              :max="4"
              :step="0.1"
            />
            <range-setting
              v-model="theme.icons.scale"
              :label="t.themes.inspector.iconScale"
              suffix="x"
              :min="0.65"
              :max="1.6"
              :step="0.05"
            />
          </div>

          <tact-collapse
            v-model="shapeOverridesOpen"
            :summary="t.themes.inspector.perComponentRadius"
          >
            <div class="grid grid-cols-2 gap-2.5 pt-2">
              <tact-select
                v-for="part in SHAPES"
                :key="part"
                :label="part"
                size="sm"
                width="w-full"
                min-width="0"
                :model-value="theme.shape[part] ?? 'inherit'"
                :options="
                  optionsFor([
                    'inherit',
                    'none',
                    'sm',
                    'md',
                    'lg',
                    'xl',
                    'full',
                    ...(part === 'avatar' ? ['circle'] : [])
                  ])
                "
                @update:model-value="
                  (value) => {
                    if (value === 'inherit') delete theme.shape[part]
                    else theme.shape[part] = value as UiTheme['shape']['button']
                  }
                "
              />
            </div>
          </tact-collapse>

          <inspector-audit-hints :issues="radiusIssues" />
        </template>

        <template v-else>
          <tact-select
            v-model="theme.motion.preset"
            :label="t.themes.inspector.timing"
            width="w-full"
            min-width="0"
            :options="optionsFor(Object.keys(motionPresets))"
          />
          <range-setting
            v-model="theme.motion.speed"
            :label="t.themes.inspector.speed"
            suffix="x"
            :min="0.25"
            :max="3"
            :step="0.25"
          />
          <div class="grid grid-cols-2 gap-3">
            <tact-select
              v-model="theme.motion.hover"
              :label="t.themes.inspector.hover"
              size="sm"
              width="w-full"
              min-width="0"
              :options="optionsFor(['none', 'lift', 'scale'])"
            />
            <tact-select
              v-model="theme.motion.press"
              :label="t.themes.inspector.press"
              size="sm"
              width="w-full"
              min-width="0"
              :options="optionsFor(['none', 'scale'])"
            />
            <tact-select
              v-model="theme.motion.dialog"
              :label="t.themes.inspector.dialog"
              size="sm"
              width="w-full"
              min-width="0"
              :options="optionsFor(['fade', 'scale', 'slide'])"
            />
            <tact-select
              v-model="theme.motion.dropdown"
              :label="t.themes.inspector.dropdown"
              size="sm"
              width="w-full"
              min-width="0"
              :options="optionsFor(['fade', 'scale', 'slide'])"
            />
          </div>
          <tact-select
            v-model="theme.motion.page"
            :label="t.themes.inspector.pageTransition"
            size="sm"
            width="w-full"
            min-width="0"
            :options="optionsFor(['fade', 'slide', 'none'])"
          />
          <div class="border-border-100 flex items-center justify-between gap-2 border-t pt-3">
            <span class="text-fg-500 text-xs">{{ t.themes.inspector.testEntrance }}</span>
            <tact-button
              size="xs"
              variant="outline"
              @click="motionDialogOpen = true"
            >
              {{ t.themes.actions.openDialog }}
            </tact-button>
          </div>
          <tact-dialog v-model="motionDialogOpen">
            <div class="space-y-4">
              <dialog-title class="text-h4 text-fg-900 font-semibold">
                {{ t.themes.inspector.motionPreviewTitle }}
              </dialog-title>
              <p class="text-body-sm text-fg-500">
                {{ t.themes.inspector.motionPreviewBody }}
              </p>
              <div class="flex justify-end">
                <tact-button
                  size="sm"
                  @click="motionDialogOpen = false"
                >
                  {{ t.themes.actions.close }}
                </tact-button>
              </div>
            </div>
          </tact-dialog>
        </template>
      </div>
    </tact-scroll-block>
  </tact-card>
</template>
