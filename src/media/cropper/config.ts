import { computed } from "vue"
import { useAddonConfig } from "../../composables/useAddonConfig"
import translations from "./messages.json"

export const useCropperLabels = () => {
  const { messages } = useAddonConfig("mediaCropper", translations)
  return computed(() => ({ ...translations.en, ...messages.value.mediaCropper }))
}
