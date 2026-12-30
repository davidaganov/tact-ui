import { computed } from "vue"
import { useAddonConfig } from "../../composables/useAddonConfig"
import translations from "./messages.json"

export const useVideoLabels = () => {
  const { messages } = useAddonConfig("mediaVideo", translations)
  return computed(() => ({ ...translations.en, ...messages.value.mediaVideo }))
}
