import type { Component, ComputedRef } from "vue"
import type { UiComponentDefaults } from "./appearance.type"
import type { DeepPartial, UiKitDirection, UiKitLocale, UiKitMessages } from "./locale.interface"
import type { UiThemeOptions } from "./theme.interface"

export type UiKitLinkComponent = Component | string

export type UiKitMediaUrlResolver = (url: string) => string | Promise<string>

/** Design options can be overridden within a nested provider. */
export interface UiKitConfig extends UiThemeOptions {
  scheme?: "light" | "dark"
  /** Optional CSS custom property overrides merged onto the theme scope and portal container. */
  tokens?: Record<string, string>
  components?: UiComponentDefaults
  locale?: UiKitLocale
  /** Overrides the text direction (`ltr` or `rtl`) independently of the active locale. */
  dir?: UiKitDirection
  /** Optional Content-Security-Policy nonce forwarded to Reka UI portals and inline styles. */
  nonce?: string
  messages?: DeepPartial<UiKitMessages>
  linkComponent?: UiKitLinkComponent
  resolveMediaUrl?: UiKitMediaUrlResolver
  tooltipDelayDuration?: number
  tooltipSkipDelayDuration?: number
}

export interface UiKitConfigContext {
  theme: ComputedRef<UiThemeOptions>
  /** The `tokens` of all providers above */
  tokens: ComputedRef<Record<string, string>>
  scheme: ComputedRef<"light" | "dark" | undefined>
  portalTarget: ComputedRef<HTMLElement | undefined>
  components: ComputedRef<UiComponentDefaults>
  tooltipDelayDuration: ComputedRef<number>
  tooltipSkipDelayDuration: ComputedRef<number>
  locale: ComputedRef<UiKitLocale>
  dir: ComputedRef<UiKitDirection>
  nonce: ComputedRef<string | undefined>
  messages: ComputedRef<UiKitMessages>
  linkComponent: ComputedRef<UiKitLinkComponent>
  resolveMediaUrl: ComputedRef<UiKitMediaUrlResolver | undefined>
  hasTooltipProvider: boolean
}
