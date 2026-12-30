export type TourState = "idle" | "resolving" | "active" | "completed" | "skipped" | "cancelled"
export interface TourStep {
  id: string
  target: string | (() => Element | null | undefined)
  title: string
  description?: string
  padding?: number
  radius?: string
  side?: "left" | "right" | "top" | "bottom"
  interactive?: boolean
  advanceOnClick?: boolean
  beforeEnter?: (signal: AbortSignal) => void | Promise<void>
  onMissing?: "skip" | "cancel"
}
export interface TourStorage {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}
export interface TourOptions {
  steps: readonly TourStep[]
  tourId: string
  disabled?: boolean
  onDisable?: (disabled: boolean) => void
  persist?: boolean
  version?: string | number
  userKey?: string
  storage?: TourStorage
  timeout?: number
  scrollIntoView?: boolean
  onError?: (error: unknown) => void
}
