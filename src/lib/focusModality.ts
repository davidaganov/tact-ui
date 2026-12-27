let lastModality: "pointer" | "keyboard" = "keyboard"
let initialized = false

const handlePointerDown = () => {
  lastModality = "pointer"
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
