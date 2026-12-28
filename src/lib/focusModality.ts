let lastModality: "pointer" | "keyboard" = "keyboard"
let initialized = false

const acceptClick = () => {}

/**
 * After a touch Reka UI closes a popup or a modal only with the `click`. iOS sends none for what cannot
 * be clicked, like a backdrop or an empty part of the page, so a tap there would do nothing.
 * A listener makes an element clickable, but it has to be on the element that is tapped.
 */
const letTapOutsideArrive = ({ pointerType, target }: PointerEvent) => {
  if (pointerType !== "touch" || !(target instanceof Node)) return
  const topLayer = [...document.querySelectorAll("[data-dismissable-layer]")].at(-1)
  if (!topLayer || topLayer.contains(target)) return
  target.addEventListener("click", acceptClick, { once: true })
}

const handlePointerDown = (event: PointerEvent) => {
  lastModality = "pointer"
  letTapOutsideArrive(event)
}

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return
  if (
    event.key === "ContextMenu" ||
    (event.shiftKey && event.key === "F10") ||
    event.key === "Tab" ||
    event.key === "Enter" ||
    event.key === " " ||
    event.key === "Escape" ||
    event.key.startsWith("Arrow")
  ) {
    lastModality = "keyboard"
  }
}

/** Every popup and modal calls this when it opens */
export const initFocusModality = () => {
  if (initialized || typeof window === "undefined") return
  initialized = true
  window.addEventListener("pointerdown", handlePointerDown, { capture: true, passive: true })
  window.addEventListener("keydown", handleKeyDown, { capture: true, passive: true })
}

export const isPointerInteraction = () => {
  initFocusModality()
  return lastModality === "pointer"
}

export const preventPointerCloseAutoFocus = (event: Event) => {
  if (!event.defaultPrevented && isPointerInteraction()) {
    event.preventDefault()
  }
}
