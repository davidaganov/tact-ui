import { computed } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export const useModelViewerLabels = () => {
  const { messages } = useAddonConfig("modelViewer", translations)
  return computed(() => ({ ...translations.en, ...messages.value.modelViewer }))
}
