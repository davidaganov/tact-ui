export type MotionPresetName = "fade" | "fadeUp" | "fadeDown" | "scale" | "slideLeft" | "slideRight"

export type MotionDurationToken = "fast" | "normal" | "slow"

export interface MotionPresetDefinition {
  initial: Record<string, number>
  animate: Record<string, number>
  exit: Record<string, number>
}

export const motionPresets: Record<MotionPresetName, MotionPresetDefinition> = {
  fade: {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 }
  },
  fadeUp: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 }
  },
  fadeDown: {
    initial: { opacity: 0, y: -12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: 8 }
  },
  scale: {
    initial: { opacity: 0, scale: 0.94 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.96 }
  },
  slideLeft: {
    initial: { opacity: 0, x: 16 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -16 }
  },
  slideRight: {
    initial: { opacity: 0, x: -16 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: 16 }
  }
}

/** The tokens of the theme */
const DURATION_VARIABLES: Record<MotionDurationToken, string> = {
  fast: "--ui-dur-fast",
  normal: "--ui-dur",
  slow: "--ui-dur-slow"
}

const FALLBACK_SECONDS: Record<MotionDurationToken, number> = {
  fast: 0.15,
  normal: 0.24,
  slow: 0.36
}

export const readMotionDuration = (
  token: MotionDurationToken | number = "normal",
  element?: Element | null
): number => {
  if (typeof token === "number") return token
  if (typeof window === "undefined" || typeof document === "undefined") {
    return FALLBACK_SECONDS[token]
  }
  const raw = getComputedStyle(element ?? document.documentElement)
    .getPropertyValue(DURATION_VARIABLES[token])
    .trim()
  if (!raw) return FALLBACK_SECONDS[token]
  if (raw.endsWith("ms")) {
    const ms = Number.parseFloat(raw)
    return Number.isFinite(ms) ? ms / 1000 : FALLBACK_SECONDS[token]
  }
  const sec = Number.parseFloat(raw)
  return Number.isFinite(sec) ? sec : FALLBACK_SECONDS[token]
}
