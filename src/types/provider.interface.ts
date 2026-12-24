import type { Component, ComputedRef } from "vue"
import type { DeepPartial, UiKitLocale, UiKitMessages } from "./locale.interface"

export type UiKitLinkComponent = Component | string

export type UiKitMediaUrlResolver = (url: string) => string | Promise<string>

export interface UiKitConfig {
  locale?: UiKitLocale
  messages?: DeepPartial<UiKitMessages>
  linkComponent?: UiKitLinkComponent
  resolveMediaUrl?: UiKitMediaUrlResolver
  tooltipDelayDuration?: number
}

export interface UiKitConfigContext {
  locale: ComputedRef<UiKitLocale>
  messages: ComputedRef<UiKitMessages>
  linkComponent: ComputedRef<UiKitLinkComponent>
  resolveMediaUrl: ComputedRef<UiKitMediaUrlResolver | undefined>
  hasTooltipProvider: boolean
}
