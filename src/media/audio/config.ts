import { computed } from "vue"
import { useAddonConfig } from "../../composables/useAddonConfig"
import translations from "./messages.json"

export const useAudioLabels = () => {
  const { messages } = useAddonConfig("mediaAudio", translations)
  return computed(() => ({ ...translations.en, ...messages.value.mediaAudio }))
}
