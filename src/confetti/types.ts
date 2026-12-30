export interface ConfettiOrigin {
  /** Horizontal origin inside the container, normalized from 0 to 1. */
  x: number
  /** Vertical origin inside the container, normalized from 0 to 1. */
  y: number
}

export interface ConfettiFireOptions {
  origin?: Partial<ConfettiOrigin>
  colors?: string[]
  count?: number
  spread?: number
  duration?: number
  angle?: number
  startVelocity?: number
  gravity?: number
  scalar?: number
}

export interface ConfettiController {
  fire: (options?: ConfettiFireOptions) => Promise<void>
  reset: () => void
}
