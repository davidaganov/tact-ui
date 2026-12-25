import { cn } from "../lib/cn"
import type { UiPartNames, UiParts } from "../types"
import { useUiKitConfig } from "./useUiKitConfig"

export const useUiParts = <K extends keyof UiPartNames>(key: K, props: { ui?: UiParts<K> }) => {
  const { components } = useUiKitConfig()
  return (part: UiPartNames[K], ...base: Parameters<typeof cn>) => {
    const defaults: UiParts<K> | undefined = components.value[key]?.ui
    return cn(...base, defaults?.[part], props.ui?.[part])
  }
}
