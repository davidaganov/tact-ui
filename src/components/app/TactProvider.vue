<script setup lang="ts">
import { computed, onMounted, provide, ref } from "vue"
import { ConfigProvider, TooltipProvider } from "reka-ui"
import {
  deepMergeMessages,
  UI_KIT_CONFIG_KEY,
  useUiKitConfig
} from "../../composables/useUiKitConfig"
import { definedValues } from "../../lib/design"
import { screenReaderTexts } from "../../lib/screenReaderTexts"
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
    props.neutral,
    props.tokens
  ].some((value) => value !== undefined)
)
/** An outer dark color does not belong to a color that is set here */
const outerDarkColors = (colors: Record<string, string> = {}) =>
  Object.fromEntries(
    Object.entries(colors).filter(
      ([name]) => props.colors?.[name] === undefined && !(name === "primary" && props.accent)
    )
  )
const theme = computed<UiThemeOptions>(() => {
  if (!scoped.value) return parent.theme.value
  const base: UiThemeOptions = props.preset ? { preset: props.preset } : parent.theme.value
  return resolveUiTheme({
    preset: base.preset,
    saturation: props.saturation ?? base.saturation,
    typography: { ...base.typography, ...definedValues(props.typography) },
    icons: { ...base.icons, ...definedValues(props.icons) },
    motion: { ...base.motion, ...definedValues(props.motion) },
    shape: { ...base.shape, ...definedValues(props.shape) },
    surface: { ...base.surface, ...definedValues(props.surface) },
    background: { ...base.background, ...definedValues(props.background) },
    colors: { ...base.colors, ...props.colors },
    darkColors: { ...outerDarkColors(base.darkColors), ...props.darkColors },

    accent: props.accent ?? base.accent,
    neutral: props.neutral ?? base.neutral,
    radius: props.radius ?? base.radius,
    density: props.density ?? base.density,
    elevation: props.elevation ?? base.elevation
  })
})
const outerTokens = computed(() => {
  const outer = Object.entries(parent.tokens.value)
  // A preset starts from scratch, like the rest of the theme
  if (props.preset || !outer.length) return {}
  const before: Record<string, string> = uiThemeTokens(parent.theme.value)
  const now: Record<string, string> = uiThemeTokens(theme.value)
  // What changes here is closer than the tokens from outside
  return Object.fromEntries(outer.filter(([key]) => now[key] === before[key]))
})
const ownTokens = computed(() => ({ ...outerTokens.value, ...props.tokens }))
const tokens = computed(() =>
  scoped.value ? { ...uiThemeTokens(theme.value), ...ownTokens.value } : undefined
)
// The wrapper is always there, because switching it on later would remount the whole app.
// Without a theme it takes no part in the layout.
const wrapperStyle = computed(() => tokens.value ?? { display: "contents" })
const portalTarget = computed(() => portal.value ?? parent.portalTarget.value)
const resolvedLocale = computed(() => props.locale ?? parent.locale.value)
const messages = computed(() =>
  deepMergeMessages(props.locale?.messages ?? parent.messages.value, props.messages)
)
const translations = computed(() => screenReaderTexts(resolvedLocale.value.code, messages.value))
const resolvedDir = computed(() => props.dir ?? props.locale?.dir ?? parent.dir.value)
const resolvedNonce = computed(() => props.nonce ?? parent.nonce.value)
const hasExplicitDir = computed(() => props.dir !== undefined || props.locale?.dir !== undefined)
const delay = computed(() => props.tooltipDelayDuration ?? parent.tooltipDelayDuration.value)
const skipDelay = computed(
  () => props.tooltipSkipDelayDuration ?? parent.tooltipSkipDelayDuration.value
)
const mergeComponentDefaults = <K extends keyof UiComponentDefaults>(
  target: UiComponentDefaults,
  key: K,
  previous: UiComponentDefaults[K],
  next: UiComponentDefaults[K]
) => {
  if (!next) return
  target[key] = {
    ...previous,
    ...next,
    ui: { ...previous?.ui, ...next.ui }
  } as UiComponentDefaults[K]
}
const components = computed<UiComponentDefaults>(() => {
  const base = parent.components.value
  const overrides = props.components
  if (!overrides) return base
  const merged: UiComponentDefaults = { ...base }
  for (const key of Object.keys(overrides) as (keyof UiComponentDefaults)[]) {
    mergeComponentDefaults(merged, key, base[key], overrides[key])
  }
  return merged
})

provide(UI_KIT_CONFIG_KEY, {
  theme,
  tokens: ownTokens,
  scheme,
  portalTarget,
  locale: resolvedLocale,
  dir: resolvedDir,
  nonce: resolvedNonce,
  messages,
  linkComponent: computed(() => props.linkComponent ?? parent.linkComponent.value),
  resolveMediaUrl: computed(() => props.resolveMediaUrl ?? parent.resolveMediaUrl.value),
  tooltipDelayDuration: delay,
  tooltipSkipDelayDuration: skipDelay,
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
    :dir="resolvedDir"
    :nonce="resolvedNonce"
    :translations="translations"
    :scroll-body="false"
  >
    <tooltip-provider
      :delay-duration="delay"
      :skip-delay-duration="skipDelay"
      :ignore-non-keyboard-focus="true"
    >
      <div
        :dir="hasExplicitDir ? resolvedDir : undefined"
        :data-ui-scope="scoped ? '' : undefined"
        :data-theme="scoped ? scheme : undefined"
        :style="wrapperStyle"
      >
        <slot />
      </div>
      <teleport
        v-if="scoped && mounted"
        to="body"
      >
        <div
          ref="portal"
          data-ui-scope
          :dir="hasExplicitDir ? resolvedDir : undefined"
          :data-theme="scheme"
          :style="tokens"
        />
      </teleport>
    </tooltip-provider>
  </config-provider>
</template>
