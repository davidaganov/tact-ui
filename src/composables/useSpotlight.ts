import { type Ref, watch } from "vue"
import { useMediaQuery } from "@vueuse/core"

type Update = (x: number, y: number) => void
const subscribers = new Set<Update>()
let detach: (() => void) | undefined

/** Adds a proximity glow to a surface. All surfaces share one pointer listener. */
export const useSpotlight = (element: Ref<HTMLElement | null>, enabled: Ref<boolean>) => {
  const pointer = useMediaQuery("(hover: hover) and (pointer: fine)")
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)")
  watch(
    [element, enabled, pointer, reducedMotion],
    ([root, active, fine, reduce], _, onCleanup) => {
      if (!root || !active || !fine || reduce) return
      const update: Update = (x, y) => {
        const rect = root.getBoundingClientRect()
        const dx = Math.max(rect.left - x, 0, x - rect.right)
        const dy = Math.max(rect.top - y, 0, y - rect.bottom)
        const opacity = Math.max(0, 1 - Math.hypot(dx, dy) / 160) ** 2
        if (opacity > 0) {
          root.style.setProperty("--ui-spotlight-x", `${x - rect.left}px`)
          root.style.setProperty("--ui-spotlight-y", `${y - rect.top}px`)
        }
        root.style.setProperty("--ui-spotlight-opacity", String(opacity))
      }
      subscribers.add(update)
      if (!detach) {
        const move = (event: PointerEvent) => {
          if (event.pointerType !== "touch")
            subscribers.forEach((fn) => fn(event.clientX, event.clientY))
        }
        const leave = () => subscribers.forEach((fn) => fn(Infinity, Infinity))
        document.addEventListener("pointermove", move, { passive: true })
        document.documentElement.addEventListener("pointerleave", leave)
        detach = () => {
          document.removeEventListener("pointermove", move)
          document.documentElement.removeEventListener("pointerleave", leave)
        }
      }
      onCleanup(() => {
        subscribers.delete(update)
        root.style.removeProperty("--ui-spotlight-opacity")
        if (!subscribers.size) {
          detach?.()
          detach = undefined
        }
      })
    },
    { immediate: true, flush: "post" }
  )
}
