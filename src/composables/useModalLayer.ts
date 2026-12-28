import { type Ref, shallowRef, watch } from "vue"
import { initFocusModality } from "../lib/focusModality"

const getZIndex = (element: Element) => Number(getComputedStyle(element).zIndex) || 0

/**
 * The `--ui-z-*` tokens order the kinds of modals, so a drawer would stay below the dialog that
 * opened it. The returned style, for the panel and its overlay, puts a modal above all modals that
 * are open already. Panels are marked with `data-ui-modal`, and the `z-index` of both elements is
 * `max(var(--ui-z-…), var(--ui-z-layer, 0))`.
 *
 * The level is known before the panel is rendered. A later change would be animated: the duration
 * of the opening animation applies to transitions as well, and `z-index` can have one.
 */
export const useModalLayer = (open: Ref<boolean>) => {
  const layerStyle = shallowRef<{ "--ui-z-layer": number }>()

  watch(
    open,
    (isOpen) => {
      // A modal that closes keeps its level until it is gone
      if (!isOpen || typeof document === "undefined") return
      initFocusModality()
      const levels = [...document.querySelectorAll("[data-ui-modal]")].map(getZIndex)
      layerStyle.value = levels.length > 0 ? { "--ui-z-layer": Math.max(...levels) + 1 } : undefined
    },
    { immediate: true }
  )

  return layerStyle
}
