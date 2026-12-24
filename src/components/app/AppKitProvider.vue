<script setup lang="ts">
import { computed, provide } from "vue"
import { ConfigProvider, TooltipProvider } from "reka-ui"
import { deepMergeMessages, UI_KIT_CONFIG_KEY } from "../../composables/useUiKitConfig"
import enMessages from "../../locales/en.json"
import type {
  DeepPartial,
  UiKitLinkComponent,
  UiKitLocale,
  UiKitMediaUrlResolver,
  UiKitMessages
} from "../../types"

const DEFAULT_LOCALE: UiKitLocale = {
  code: "en",
  dir: "ltr",
  messages: enMessages
}

const props = withDefaults(
  defineProps<{
    locale?: UiKitLocale
    messages?: DeepPartial<UiKitMessages>
    linkComponent?: UiKitLinkComponent
    resolveMediaUrl?: UiKitMediaUrlResolver
    tooltipDelayDuration?: number
  }>(),
  {
    locale: undefined,
    messages: undefined,
    linkComponent: "a",
    resolveMediaUrl: undefined,
    tooltipDelayDuration: 250
  }
)

const resolvedLocale = computed(() => props.locale ?? DEFAULT_LOCALE)

const resolvedMessages = computed(() =>
  deepMergeMessages(resolvedLocale.value.messages, props.messages)
)

const resolvedLinkComponent = computed(() => props.linkComponent ?? "a")

const resolvedMediaUrlResolver = computed(() => props.resolveMediaUrl)

provide(UI_KIT_CONFIG_KEY, {
  locale: resolvedLocale,
  messages: resolvedMessages,
  linkComponent: resolvedLinkComponent,
  resolveMediaUrl: resolvedMediaUrlResolver,
  hasTooltipProvider: true
})
</script>

<template>
  <config-provider
    :locale="resolvedLocale.code"
    :dir="resolvedLocale.dir"
  >
    <tooltip-provider
      :delay-duration="props.tooltipDelayDuration"
      :ignore-non-keyboard-focus="true"
    >
      <slot />
    </tooltip-provider>
  </config-provider>
</template>
