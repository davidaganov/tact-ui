import { computed } from "vue"
import type { UiKitMessages } from "../types"
import { useUiKitConfig } from "./useUiKitConfig"

export const useAddonConfig = <K extends keyof UiKitMessages>(
  section: K,
  translations: Record<string, NonNullable<UiKitMessages[K]>>
) => {
  const config = useUiKitConfig()
  const messages = computed(() => {
    const language = config.locale.value.code.toLowerCase().split(/[-_]/)[0]
    const overrides = config.messages.value
    return {
      ...overrides,
      [section]: { ...translations.en, ...translations[language], ...overrides[section] }
    }
  })
  return { ...config, messages }
}
