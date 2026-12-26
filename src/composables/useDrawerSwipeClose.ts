import {
  computed,
  type ComputedRef,
  type CSSProperties,
  getCurrentInstance,
  onBeforeUnmount,
  ref,
  type Ref
} from "vue"
import type { UseDrawerSwipeCloseOptions } from "../types"

export interface UseDrawerSwipeCloseReturn {
  isSwiping: Ref<boolean>
  cardStyle: ComputedRef<CSSProperties>
  resetSwipeState: () => void
  handleSwipeStart: (event: PointerEvent) => void
}

export const useDrawerSwipeClose = (
  options: UseDrawerSwipeCloseOptions
): UseDrawerSwipeCloseReturn => {
  const translateY = ref(0)
  const isSwiping = ref(false)
  const isClosingAnimation = ref(false)
  const startY = ref(0)
  let closeTimer: ReturnType<typeof setTimeout> | null = null

  const clearCloseTimer = () => {
    if (closeTimer) {
      clearTimeout(closeTimer)
      closeTimer = null
    }
  }

  const cardStyle = computed<CSSProperties>(() => {
    if (!options.isMobile.value || options.fullScreen.value) return {}

    const isDragging = isSwiping.value || translateY.value > 0
    if (!isDragging && !isClosingAnimation.value) return {}

    return {
      transform: `translateY(${translateY.value}px)`,
      transition: isSwiping.value ? "none" : "transform 0.22s ease-out",
      ...(isSwiping.value || isClosingAnimation.value ? { animation: "none" } : {})
    }
  })

  const removeDocumentListeners = () => {
    if (typeof document === "undefined") return
    document.removeEventListener("pointermove", handlePointerMove)
    document.removeEventListener("pointerup", handlePointerEnd)
    document.removeEventListener("pointercancel", handlePointerEnd)
  }

  const resetSwipeState = () => {
    clearCloseTimer()
    removeDocumentListeners()
    translateY.value = 0
    isSwiping.value = false
    isClosingAnimation.value = false
  }

  const handlePointerMove = (moveEvent: PointerEvent) => {
    if (!isSwiping.value) return
    translateY.value = Math.max(0, moveEvent.clientY - startY.value)
  }

  const handlePointerEnd = () => {
    if (!isSwiping.value) return
    isSwiping.value = false
    removeDocumentListeners()

    if (translateY.value > 80) {
      isClosingAnimation.value = true
      translateY.value = typeof window !== "undefined" ? window.innerHeight : 600
      clearCloseTimer()
      closeTimer = setTimeout(() => {
        closeTimer = null
        if (options.closeConfirm.value) {
          options.onRequestCloseConfirm()
          isClosingAnimation.value = false
          translateY.value = 0
          return
        }

        options.onCloseConfirmed()
      }, 220)
    } else {
      translateY.value = 0
    }
  }

  const handleSwipeStart = (event: PointerEvent) => {
    if (!options.isMobile.value || options.fullScreen.value || typeof document === "undefined") {
      return
    }
    if (event.pointerType === "mouse" && event.button !== 0) return

    const target = event.target
    if (target instanceof Element && target.closest("button, a, input, select, textarea")) {
      return
    }

    if (event.pointerType === "mouse") event.preventDefault()
    if (event.currentTarget instanceof HTMLElement && typeof event.pointerId === "number") {
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // Ignore synthetic events without an active pointer
      }
    }

    startY.value = event.clientY
    isSwiping.value = true
    isClosingAnimation.value = false

    document.addEventListener("pointermove", handlePointerMove)
    document.addEventListener("pointerup", handlePointerEnd)
    document.addEventListener("pointercancel", handlePointerEnd)
  }

  if (getCurrentInstance()) {
    onBeforeUnmount(resetSwipeState)
  }

  return {
    isSwiping,
    cardStyle,
    resetSwipeState,
    handleSwipeStart
  }
}
