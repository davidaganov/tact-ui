import { onScopeDispose, type Ref, watch } from "vue"

const POST_ANIMATION_CHECK_MS = 350

let activeLockCount = 0
let previousHtmlOverflow = ""
let postReleaseTimer: ReturnType<typeof setTimeout> | null = null

const hasOpenDialogInDom = (): boolean => {
  if (typeof document === "undefined") return false
  return Boolean(document.querySelector('[role="dialog"][data-state="open"]'))
}

const clearDocumentScrollLockStyles = () => {
  if (typeof document === "undefined") return
  document.documentElement.style.overflow =
    previousHtmlOverflow === "hidden" ? "" : previousHtmlOverflow
  if (!hasOpenDialogInDom()) {
    if (document.body.style.overflow === "hidden") {
      document.body.style.overflow = ""
    }
    if (document.body.style.pointerEvents === "none") {
      document.body.style.pointerEvents = ""
    }
  }
}

const cancelPostReleaseCheck = () => {
  if (postReleaseTimer !== null) {
    clearTimeout(postReleaseTimer)
    postReleaseTimer = null
  }
}

const schedulePostReleaseCheck = () => {
  if (typeof window === "undefined") return
  cancelPostReleaseCheck()
  const verifyUnlocked = () => {
    if (activeLockCount === 0 && !hasOpenDialogInDom()) {
      clearDocumentScrollLockStyles()
    }
  }
  queueMicrotask(verifyUnlocked)
  window.requestAnimationFrame(verifyUnlocked)
  postReleaseTimer = setTimeout(() => {
    postReleaseTimer = null
    verifyUnlocked()
  }, POST_ANIMATION_CHECK_MS)
}

const applyScrollLock = () => {
  if (typeof document === "undefined") return
  cancelPostReleaseCheck()
  if (activeLockCount === 0) {
    const htmlOverflow = document.documentElement.style.overflow
    previousHtmlOverflow = htmlOverflow === "hidden" ? "" : htmlOverflow
    document.documentElement.style.overflow = "hidden"
  }
  activeLockCount += 1
}

const releaseScrollLock = () => {
  if (typeof document === "undefined") return
  if (activeLockCount > 0) {
    activeLockCount -= 1
  }
  if (activeLockCount === 0) {
    clearDocumentScrollLockStyles()
    schedulePostReleaseCheck()
  }
}

export const reconcileDocumentScrollLock = (): void => {
  if (typeof document === "undefined") return
  if (!hasOpenDialogInDom()) {
    activeLockCount = 0
    previousHtmlOverflow = ""
    clearDocumentScrollLockStyles()
  }
}

export const useDocumentScrollLock = (isLocked: Ref<boolean>): void => {
  let hasOwnLock = false

  const syncLock = (locked: boolean) => {
    if (locked && !hasOwnLock) {
      applyScrollLock()
      hasOwnLock = true
    } else if (!locked && hasOwnLock) {
      releaseScrollLock()
      hasOwnLock = false
    }
  }

  watch(isLocked, syncLock, { immediate: true })

  onScopeDispose(() => {
    if (hasOwnLock) {
      releaseScrollLock()
      hasOwnLock = false
    }
  })
}
