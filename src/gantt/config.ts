import { computed } from "vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export const useGanttLabels = () => {
  const { messages } = useAddonConfig("gantt", translations)
  return computed(() => ({ ...translations.en, ...messages.value.gantt }))
}
