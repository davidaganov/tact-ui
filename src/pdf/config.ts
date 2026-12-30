import { computed } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export const usePdfLabels = () => {
  const { messages } = useAddonConfig("pdf", translations)
  return computed(() => ({ ...translations.en, ...messages.value.pdf }))
}
