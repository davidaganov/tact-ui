import type { CreateTypes } from "canvas-confetti"
import { onBeforeUnmount, onMounted, ref, type Ref } from "vue"
import {
  clampParticleCount,
  durationToTicks,
  normalizeConfettiOrigin,
  resolveProviderConfettiColors
} from "./colors"
import type { ConfettiController, ConfettiFireOptions } from "./types"

export interface UseTactConfettiOptions {
  /** Target container element; defaults to document.body if omitted. */
  container?: Ref<HTMLElement | null>
  /** Existing canvas element if owned by a component like TactConfetti. */
  canvas?: Ref<HTMLCanvasElement | null>
  colors?: string[]
  count?: number
  spread?: number
  duration?: number
  origin?: { x?: number; y?: number }
  maxParticles?: number
  maxDuration?: number
  maxConcurrent?: number
  respectReducedMotion?: boolean
}

const prefersReducedMotion = (): boolean => {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export const useTactConfetti = (options: UseTactConfettiOptions = {}): ConfettiController => {
  const maxParticles = options.maxParticles ?? 240
  const maxDuration = options.maxDuration ?? 5000
  const maxConcurrent = options.maxConcurrent ?? 4
  const respectReducedMotion = options.respectReducedMotion ?? true

  let instance: CreateTypes | null = null
  let ownedCanvas: HTMLCanvasElement | null = null
  let activeCount = 0
  let pendingResolvers: (() => void)[] = []
  let reducedMotionQuery: MediaQueryList | null = null
  const isMounted = ref(false)

  const resolvePending = () => {
    const list = pendingResolvers
    pendingResolvers = []
    for (const resolve of list) resolve()
  }

  const removeOwnedCanvas = () => {
    if (ownedCanvas) {
      ownedCanvas.remove()
      ownedCanvas = null
    }
  }

  const reset = () => {
    try {
      instance?.reset()
    } catch {
      // Ignore reset errors if canvas was detached.
    }
    activeCount = 0
    resolvePending()
  }

  const ensureInstance = async (): Promise<{
    fn: CreateTypes
    host: HTMLElement | null
    height: number
  } | null> => {
    if (typeof window === "undefined" || typeof document === "undefined") return null

    const targetCanvas = options.canvas?.value ?? ownedCanvas
    let canvasEl = targetCanvas
    if (!canvasEl) {
      const host = options.container?.value ?? document.body
      const created = document.createElement("canvas")
      created.setAttribute("aria-hidden", "true")
      created.style.position = options.container?.value ? "absolute" : "fixed"
      created.style.inset = "0"
      created.style.width = "100%"
      created.style.height = "100%"
      created.style.pointerEvents = "none"
      created.style.zIndex = "50"
      host.appendChild(created)
      ownedCanvas = created
      canvasEl = created
    }

    const ensureCanvasSize = () => {
      const rect = canvasEl.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        if (canvasEl.width !== Math.round(rect.width)) canvasEl.width = Math.round(rect.width)
        if (canvasEl.height !== Math.round(rect.height)) canvasEl.height = Math.round(rect.height)
      }
      return rect
    }

    const rect = ensureCanvasSize()
    if (!instance) {
      const mod = await import("canvas-confetti")
      const factory = mod.default ?? (mod as unknown as { create: typeof mod.default.create })
      instance = factory.create(canvasEl, { resize: true, useWorker: false })
    }

    const host = options.container?.value ?? canvasEl.parentElement ?? document.documentElement
    return { fn: instance, host, height: rect.height || canvasEl.height || 400 }
  }

  const fire = async (overrides: ConfettiFireOptions = {}): Promise<void> => {
    if (typeof window === "undefined" || typeof document === "undefined") return
    if (document.hidden) return
    if (respectReducedMotion && prefersReducedMotion()) return

    // Coalesce burst requests above concurrency cap so rapid calls stay bounded and always resolve.
    if (activeCount >= maxConcurrent) {
      return new Promise<void>((resolve) => {
        pendingResolvers.push(resolve)
      })
    }

    const ready = await ensureInstance()
    if (!ready) return

    const colors = resolveProviderConfettiColors(ready.host, overrides.colors ?? options.colors)
    const origin = normalizeConfettiOrigin(overrides.origin ?? options.origin)
    const particleCount = clampParticleCount(overrides.count ?? options.count, maxParticles)
    const ticks = durationToTicks(overrides.duration ?? options.duration, maxDuration)

    const defaultVelocity = Math.max(16, Math.min(42, Math.round(ready.height * 0.085)))

    activeCount += 1
    try {
      const result = ready.fn({
        particleCount,
        spread: overrides.spread ?? options.spread ?? 70,
        origin,
        colors,
        ticks,
        angle: overrides.angle ?? 90,
        startVelocity: overrides.startVelocity ?? defaultVelocity,
        gravity: overrides.gravity ?? (ready.height < 360 ? 0.75 : 1),
        scalar: overrides.scalar ?? (ready.height < 360 ? 0.85 : 1),
        disableForReducedMotion: respectReducedMotion
      })
      if (result) await result
    } finally {
      activeCount = Math.max(0, activeCount - 1)
      if (activeCount === 0) resolvePending()
    }
  }

  const handleVisibilityChange = () => {
    if (typeof document !== "undefined" && document.hidden) reset()
  }

  const handleReducedMotionChange = (event: MediaQueryListEvent) => {
    if (respectReducedMotion && event.matches) reset()
  }

  onMounted(() => {
    isMounted.value = true
    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange)
    }
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
      reducedMotionQuery.addEventListener?.("change", handleReducedMotionChange)
    }
  })

  onBeforeUnmount(() => {
    isMounted.value = false
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
    }
    reducedMotionQuery?.removeEventListener?.("change", handleReducedMotionChange)
    reducedMotionQuery = null
    reset()
    instance = null
    removeOwnedCanvas()
  })

  return { fire, reset }
}
