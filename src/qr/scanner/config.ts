import { computed } from "vue"
import { useAddonConfig } from "../../composables/useAddonConfig"
import translations from "./messages.json"

export const useQrScannerLabels = () => {
  const { messages } = useAddonConfig("qrScanner", translations)
  return computed(() => ({ ...translations.en, ...messages.value.qrScanner }))
}
