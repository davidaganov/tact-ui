import { onBeforeUnmount, ref } from "vue"

export interface DragTiltOptions {
  maxAngle?: number
  sensitivity?: number
  smoothing?: number
  decay?: number
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export const useDragTilt = (options: DragTiltOptions = {}) => {
  const maxAngle = options.maxAngle ?? 6
  const sensitivity = options.sensitivity ?? 0.55
  const smoothing = options.smoothing ?? 0.22
  const decay = options.decay ?? 0.82

  const tilt = ref(0)
  let targetTilt = 0
  let lastX = 0
  let frameId: number | null = null
  let active = false

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)

  const tick = () => {
    if (!active) {
      frameId = null
      return
    }
    const next = tilt.value + (targetTilt - tilt.value) * smoothing
    tilt.value = Math.abs(next) < 0.02 && Math.abs(targetTilt) < 0.02 ? 0 : next
    targetTilt *= decay
    if (Math.abs(targetTilt) < 0.02) targetTilt = 0
    frameId = requestAnimationFrame(tick)
  }

  const start = (clientX: number) => {
    lastX = clientX
    targetTilt = 0
    tilt.value = 0
    active = true
    if (typeof window !== "undefined" && !prefersReducedMotion() && frameId === null) {
      frameId = requestAnimationFrame(tick)
    }
  }

  const move = (clientX: number) => {
    const dx = clientX - lastX
    lastX = clientX
    if (!active || prefersReducedMotion()) return
    const impulse = clamp(dx * sensitivity, -maxAngle, maxAngle)
    if (Math.abs(impulse) > 0.15) {
      targetTilt = clamp(targetTilt * 0.45 + impulse, -maxAngle, maxAngle)
    }
  }

  const stop = () => {
    active = false
    targetTilt = 0
    tilt.value = 0
    if (frameId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(frameId)
      frameId = null
    }
  }

  onBeforeUnmount(stop)

  return { tilt, start, move, stop }
}
