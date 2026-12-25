import { onScopeDispose, type Ref, watch } from "vue"

const POST_ANIMATION_CHECK_MS = 350
/** `theme-base.css` drops the lock of Reka UI from `<body>` while this attribute is on `<html>` */
const SCROLL_LOCK_ATTRIBUTE = "data-ui-scroll-lock"

let activeLockCount = 0
let previousHtmlOverflow = ""
let previousHtmlBackground: string | undefined
let postReleaseTimer: ReturnType<typeof setTimeout> | null = null

const hasOpenDialogInDom = (): boolean => {
  if (typeof document === "undefined") return false
  return Boolean(document.querySelector('[role="dialog"][data-state="open"]'))
}

/** The page scrolls inside `<body>` only when `<html>` has an overflow of its own as well */
const isBodyScrollContainer = (): boolean =>
  [document.documentElement, document.body].every((element) =>
    /auto|scroll|hidden/.test(getComputedStyle(element).overflowY)
  )

const isOpaque = (color: string): boolean => !/^(?:rgba|transparent)|\//.test(color)

/**
 * `scrollbar-gutter: stable` keeps the page still, but overlays cannot paint over the gutter, and it
 * stays as a bright strip next to the dimmed page. The gutter shows the background colour of
 * `<html>`, which is visible nowhere else as long as `<body>` covers the viewport.
 */
const dimScrollbarGutter = () => {
  const { documentElement: root, body } = document
  // Not `clientWidth`: it ignores a gutter without a scrollbar
  const page = root.getBoundingClientRect()
  if (window.innerWidth <= page.width) return

  const { left, top, right, bottom } = body.getBoundingClientRect()
  const coversViewport =
    left <= page.left && top <= 0 && right >= page.right && bottom >= window.innerHeight
  const { backgroundColor: bodyColor, backgroundImage } = getComputedStyle(body)
  if (!coversViewport || !isOpaque(bodyColor) || backgroundImage !== "none") return

  const rootColor = getComputedStyle(root).backgroundColor
  const gutterColor = isOpaque(rootColor) ? rootColor : bodyColor
  previousHtmlBackground = root.style.backgroundColor
  // Unlike a computed colour, the token follows a theme change while the overlay is open
  root.style.backgroundColor = "var(--ui-bg)"
  const isToken = getComputedStyle(root).backgroundColor === gutterColor
  root.style.backgroundColor = `color-mix(in srgb, ${isToken ? "var(--ui-bg)" : gutterColor}, #000 40%)`
}

const restoreScrollbarGutter = () => {
  if (previousHtmlBackground === undefined) return
  document.documentElement.style.backgroundColor = previousHtmlBackground
  previousHtmlBackground = undefined
}

const clearDocumentScrollLockStyles = () => {
  if (typeof document === "undefined") return
  restoreScrollbarGutter()
  document.documentElement.removeAttribute(SCROLL_LOCK_ATTRIBUTE)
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
    const { documentElement: root } = document
    // Reka UI hides the overflow of `<body>` too. Two locks would make `<body>` a scroll container
    // and `position: sticky` elements of the page would jump out of view.
    root.toggleAttribute(SCROLL_LOCK_ATTRIBUTE, !isBodyScrollContainer())
    const htmlOverflow = root.style.overflow
    previousHtmlOverflow = htmlOverflow === "hidden" ? "" : htmlOverflow
    root.style.overflow = "hidden"
    dimScrollbarGutter()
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
