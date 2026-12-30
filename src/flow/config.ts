import { computed } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export const useFlowLabels = () => {
  const { messages } = useAddonConfig("flow", translations)
  return computed(() => messages.value.flow ?? translations.en)
}
