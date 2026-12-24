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
  handleSwipeStart: (event: TouchEvent) => void
}

export const useDrawerSwipeClose = (
  options: UseDrawerSwipeCloseOptions
): UseDrawerSwipeCloseReturn => {
  const translateY = ref(0)
  const isSwiping = ref(false)
  const isClosingAnimation = ref(false)
  const touchStartY = ref(0)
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
      transition: isSwiping.value ? "none" : "transform 0.3s ease-out",
      ...(isSwiping.value || isClosingAnimation.value ? { animation: "none" } : {})
    }
  })

  const resetSwipeState = () => {
    clearCloseTimer()
    translateY.value = 0
    isSwiping.value = false
    isClosingAnimation.value = false
  }

  const handleTouchMove = (moveEvent: TouchEvent) => {
    if (!isSwiping.value) return
    const touch = moveEvent.touches[0]
    if (!touch) return

    translateY.value = Math.max(0, touch.clientY - touchStartY.value)

    if (moveEvent.cancelable) moveEvent.preventDefault()
  }

  const removeDocumentListeners = () => {
    if (typeof document === "undefined") return
    document.removeEventListener("touchmove", handleTouchMove)
    document.removeEventListener("touchend", handleTouchEnd)
  }

  const handleTouchEnd = () => {
    isSwiping.value = false
    removeDocumentListeners()

    if (translateY.value > 100) {
      isClosingAnimation.value = true
      translateY.value = typeof window !== "undefined" ? window.innerHeight : 0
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
      }, 300)
    } else {
      translateY.value = 0
    }
  }

  const handleSwipeStart = (event: TouchEvent) => {
    if (!options.isMobile.value || options.fullScreen.value || typeof document === "undefined") {
      return
    }

    const target = event.target
    if (target instanceof Element && (target.closest("button") || target.closest("dialog-close"))) {
      return
    }

    const touch = event.touches[0]
    if (!touch) return

    touchStartY.value = touch.clientY
    isSwiping.value = true
    isClosingAnimation.value = false

    document.addEventListener("touchmove", handleTouchMove, { passive: false })
    document.addEventListener("touchend", handleTouchEnd)
  }

  if (getCurrentInstance()) {
    onBeforeUnmount(() => {
      clearCloseTimer()
      removeDocumentListeners()
    })
  }

  return {
    isSwiping,
    cardStyle,
    resetSwipeState,
    handleSwipeStart
  }
}
