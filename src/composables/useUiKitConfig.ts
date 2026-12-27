import { computed, inject, type InjectionKey } from "vue"
import enMessages from "../locales/en.json"
import type {
  DeepPartial,
  UiKitConfig,
  UiKitConfigContext,
  UiKitLocale,
  UiKitMessages
} from "../types"

const DEFAULT_LOCALE: UiKitLocale = {
  code: "en",
  dir: "ltr",
  messages: enMessages
}

export const defineUiKitConfig = (config: UiKitConfig): UiKitConfig => config

export const UI_KIT_CONFIG_KEY: InjectionKey<UiKitConfigContext> = Symbol.for("vue-ui-kit:config")

export const deepMergeMessages = (
  base: UiKitMessages,
  override?: DeepPartial<UiKitMessages>
): UiKitMessages => {
  if (!override) return base

  return {
    common: {
      ...base.common,
      ...override.common
    },
    avatar: {
      ...base.avatar,
      ...override.avatar
    },
    media: {
      ...base.media,
      ...override.media
    },
    dateRange: {
      ...base.dateRange,
      ...override.dateRange
    },
    localePicker: {
      ...base.localePicker,
      ...override.localePicker
    },
    toast: {
      ...base.toast,
      ...override.toast
    },
    statusPage: {
      ...base.statusPage,
      ...override.statusPage
    },
    offlineBanner: {
      ...base.offlineBanner,
      ...override.offlineBanner
    },
    unsavedChangesDialog: {
      ...base.unsavedChangesDialog,
      ...override.unsavedChangesDialog
    }
  }
}

export const useUiKitConfig = (): UiKitConfigContext => {
  const injected = inject(UI_KIT_CONFIG_KEY, null)

  if (injected) return injected

  return {
    locale: computed(() => DEFAULT_LOCALE),
    dir: computed(() => DEFAULT_LOCALE.dir),
    nonce: computed(() => undefined),
    messages: computed(() => DEFAULT_LOCALE.messages),
    linkComponent: computed(() => "a"),
    resolveMediaUrl: computed(() => undefined),
    components: computed(() => ({})),
    tooltipDelayDuration: computed(() => 250),
    tooltipSkipDelayDuration: computed(() => 300),
    theme: computed(() => ({})),
    scheme: computed(() => undefined),
    portalTarget: computed(() => undefined),
    hasTooltipProvider: false
  }
}
