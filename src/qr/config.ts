import { computed } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export const useQrLabels = () => {
  const { messages } = useAddonConfig("qr", translations)
  return computed(() => ({ ...translations.en, ...messages.value.qr }))
}
