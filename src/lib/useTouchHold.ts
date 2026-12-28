import { onBeforeUnmount, type Ref } from "vue"
import { useEventListener } from "@vueuse/core"

const HOLD_MS = 250
const SLOP = 8

/**
 * A finger on a card usually wants to scroll, so a touch picks the card up only after a short hold.
 * Until then the browser may take the gesture over, afterwards the page has to stand still.
 *
 * In another column or cell Vue creates the card again, but the touch stays with the removed element.
 * Its events do not reach `root` any more, so every card has to call `keepStill` on `touchmove` itself.
 */
export const useTouchHold = (root: Ref<HTMLElement | null>, isDragging: () => boolean) => {
  let timer: ReturnType<typeof setTimeout> | undefined
  let startX = 0
  let startY = 0

  const release = () => {
    clearTimeout(timer)
  }

  const hold = (event: PointerEvent, pickUp: () => void) => {
    release()
    startX = event.clientX
    startY = event.clientY
    timer = setTimeout(() => {
      pickUp()
      // The pointer events must not get lost with the element either
      root.value?.setPointerCapture?.(event.pointerId)
    }, HOLD_MS)
  }

  const hasMovedAway = (event: PointerEvent) =>
    Math.hypot(event.clientX - startX, event.clientY - startY) > SLOP

  const keepStill = (event: Event) => {
    if (event.cancelable && isDragging()) event.preventDefault()
  }

  useEventListener(root, "contextmenu", keepStill)
  onBeforeUnmount(release)

  return { hold, release, hasMovedAway, keepStill }
}
