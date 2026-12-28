/** The `overflow` is the one from before the first of several animations in a row */
const activeHeightAnimations = new WeakMap<HTMLElement, { anim: Animation; overflow: string }>()
const activeFlipAnimations = new WeakMap<HTMLElement, Animation>()

const EASING = "cubic-bezier(0.22, 1, 0.36, 1)"

const isReducedMotion = () =>
  typeof window === "undefined" ||
  Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)

export const captureHeights = (elements: readonly HTMLElement[]) => {
  const heights = new Map<HTMLElement, number>()
  for (const el of elements) {
    heights.set(el, el.getBoundingClientRect().height)
  }
  return heights
}

export const animateCapturedHeights = (prevHeights: Map<HTMLElement, number>, duration = 240) => {
  if (isReducedMotion()) return

  for (const [el, prevHeight] of prevHeights) {
    if (typeof el.animate !== "function") continue
    const running = activeHeightAnimations.get(el)
    const startHeight = running ? el.getBoundingClientRect().height : prevHeight
    running?.anim.cancel()

    const endHeight = el.getBoundingClientRect().height
    if (Math.abs(endHeight - startHeight) < 1) continue

    const overflow = running?.overflow ?? el.style.overflow
    el.style.overflow = "hidden"
    const anim = el.animate([{ height: `${startHeight}px` }, { height: `${endHeight}px` }], {
      duration,
      easing: EASING
    })
    activeHeightAnimations.set(el, { anim, overflow })

    const cleanup = () => {
      if (activeHeightAnimations.get(el)?.anim === anim) {
        activeHeightAnimations.delete(el)
        el.style.overflow = overflow
      }
    }
    anim.addEventListener("finish", cleanup, { once: true })
    anim.addEventListener("cancel", cleanup, { once: true })
  }
}

export interface CapturedRect {
  left: number
  top: number
  width: number
  height: number
}

export const captureRectsByKey = (elements: readonly HTMLElement[], keyAttr: string) => {
  const rects = new Map<string, CapturedRect>()
  for (const el of elements) {
    const key = el.getAttribute(keyAttr)
    if (!key) continue
    const r = el.getBoundingClientRect()
    rects.set(key, { left: r.left, top: r.top, width: r.width, height: r.height })
  }
  return rects
}

export const animateCapturedPositions = (
  prevRects: Map<string, CapturedRect>,
  elements: readonly HTMLElement[],
  keyAttr: string,
  ignoreKey?: string,
  duration = 220
) => {
  if (isReducedMotion()) return

  for (const el of elements) {
    if (typeof el.animate !== "function") continue
    const key = el.getAttribute(keyAttr)
    if (!key || key === ignoreKey) continue
    const prev = prevRects.get(key)
    if (!prev) continue

    activeFlipAnimations.get(el)?.cancel()
    const next = el.getBoundingClientRect()
    const dx = prev.left - next.left
    const dy = prev.top - next.top
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue

    const anim = el.animate(
      [{ transform: `translate3d(${dx}px, ${dy}px, 0)` }, { transform: "translate3d(0, 0, 0)" }],
      { duration, easing: EASING }
    )
    activeFlipAnimations.set(el, anim)
    const cleanup = () => {
      if (activeFlipAnimations.get(el) === anim) activeFlipAnimations.delete(el)
    }
    anim.addEventListener("finish", cleanup, { once: true })
    anim.addEventListener("cancel", cleanup, { once: true })
  }
}
