<script setup lang="ts">
import { computed, onMounted, provide, ref } from "vue"
import { ConfigProvider, TooltipProvider } from "reka-ui"
import {
  deepMergeMessages,
  UI_KIT_CONFIG_KEY,
  useUiKitConfig
} from "../../composables/useUiKitConfig"
import { resolveUiTheme, uiThemeTokens } from "../../lib/theme"
import type { UiComponentDefaults, UiThemeOptions } from "../../types"
import type { UiKitConfig } from "../../types/provider.interface"

const props = defineProps<UiKitConfig>()
const parent = useUiKitConfig()
const mounted = ref(false)
const portal = ref<HTMLElement>()
const scheme = computed(() => props.scheme ?? parent.scheme.value)
const scoped = computed(() =>
  [
    props.scheme,
    props.preset,
    props.accent,
    props.radius,
    props.density,
    props.elevation,
    props.typography,
    props.colors,
    props.darkColors,
    props.saturation,
    props.surface,
    props.background,
    props.shape,
    props.motion,
    props.icons,
    props.neutral
  ].some((value) => value !== undefined)
)
const theme = computed<UiThemeOptions>(() => {
  if (!scoped.value) return parent.theme.value
  const base: UiThemeOptions = props.preset ? { preset: props.preset } : parent.theme.value
  return resolveUiTheme({
    preset: base.preset,
    saturation: props.saturation ?? base.saturation,
    typography: { ...base.typography, ...props.typography },
    icons: { ...base.icons, ...props.icons },
    motion: { ...base.motion, ...props.motion },
    shape: { ...base.shape, ...props.shape },
    surface: { ...base.surface, ...props.surface },
    background: { ...base.background, ...props.background },
    colors: { ...base.colors, ...props.colors },
    darkColors: { ...base.darkColors, ...props.darkColors },

    accent: props.accent ?? base.accent,
    neutral: props.neutral ?? base.neutral,
    radius: props.radius ?? base.radius,
    density: props.density ?? base.density,
    elevation: props.elevation ?? base.elevation
  })
})
const tokens = computed(() => (scoped.value ? uiThemeTokens(theme.value) : undefined))
const portalTarget = computed(() => portal.value ?? parent.portalTarget.value)
const resolvedLocale = computed(() => props.locale ?? parent.locale.value)
const delay = computed(() => props.tooltipDelayDuration ?? parent.tooltipDelayDuration.value)
const components = computed<UiComponentDefaults>(() => {
  const base = parent.components.value
  const overrides = props.components
  if (!overrides) return base
  const merged = { ...base }
  for (const key of Object.keys(overrides) as (keyof UiComponentDefaults)[]) {
    const previous = base[key]
    const next = overrides[key]
    Object.assign(merged, { [key]: { ...previous, ...next, ui: { ...previous?.ui, ...next?.ui } } })
  }
  return merged
})

provide(UI_KIT_CONFIG_KEY, {
  theme,
  scheme,
  portalTarget,
  locale: resolvedLocale,
  messages: computed(() =>
    deepMergeMessages(props.locale?.messages ?? parent.messages.value, props.messages)
  ),
  linkComponent: computed(() => props.linkComponent ?? parent.linkComponent.value),
  resolveMediaUrl: computed(() => props.resolveMediaUrl ?? parent.resolveMediaUrl.value),
  tooltipDelayDuration: delay,
  components,
  hasTooltipProvider: true
})
onMounted(() => {
  mounted.value = true
})
</script>

<template>
  <config-provider
    :teleport-to="portalTarget"
    :locale="resolvedLocale.code"
    :dir="resolvedLocale.dir"
  >
    <tooltip-provider
      :delay-duration="delay"
      :ignore-non-keyboard-focus="true"
    >
      <div
        v-if="scoped"
        data-ui-scope
        :data-theme="scheme"
        :style="tokens"
      >
        <slot />
      </div>
      <slot v-else />
      <teleport
        v-if="scoped && mounted"
        to="body"
      >
        <div
          ref="portal"
          data-ui-scope
          :data-theme="scheme"
          :style="tokens"
        />
      </teleport>
    </tooltip-provider>
  </config-provider>
</template>
