import { type App, computed, type ComputedRef, inject, type InjectionKey, ref } from "vue"
import type {
  ToastDefaults,
  ToastInput,
  ToastItem,
  ToastOptions,
  ToastPosition,
  ToastUpdate,
  ToastVariant
} from "../types"

export interface UseToastReturn {
  items: ComputedRef<readonly ToastItem[]>
  byPosition: ComputedRef<(position: ToastPosition) => readonly ToastItem[]>
  getById: (id: string) => ToastItem | undefined
  exists: (id: string) => boolean
  notify: (options: ToastInput) => string
  success: (message: string, options?: ToastOptions) => string
  error: (message: string, options?: ToastOptions) => string
  warning: (message: string, options?: ToastOptions) => string
  info: (message: string, options?: ToastOptions) => string
  update: (id: string, updates: ToastUpdate) => void
  pause: (id: string) => void
  resume: (id: string) => void
  close: (id: string) => void
  closeAll: () => void
  updateDefaults: (options: ToastDefaults) => void
}

const TOAST_KEY: InjectionKey<UseToastReturn> = Symbol.for("vue-ui-kit:toast")

export const createToast = () => {
  const isClient = typeof window !== "undefined"
  const items = ref<ToastItem[]>([])
  const defaultTimeout = ref(5000)
  const defaultPosition = ref<ToastPosition>("bottom")
  const defaultVariant = ref<ToastVariant>("solid")
  const maxStack = ref(5)
  const timers = new Map<string, ReturnType<typeof setTimeout>>()
  const remaining = new Map<string, number>()
  const deadlines = new Map<string, number>()
  const progressIntervals = new Map<string, ReturnType<typeof setInterval>>()

  const clearTimer = (id: string) => {
    deadlines.delete(id)
    const timerId = timers.get(id)
    if (timerId !== undefined) {
      clearTimeout(timerId)
      timers.delete(id)
    }
  }

  const clearProgressInterval = (id: string) => {
    const intervalId = progressIntervals.get(id)
    if (intervalId !== undefined) {
      clearInterval(intervalId)
      progressIntervals.delete(id)
    }
  }

  const close = (id: string): void => {
    const index = items.value.findIndex((item) => item.id === id)
    if (index === -1) return

    const target = items.value[index]
    remaining.delete(id)
    clearTimer(id)
    clearProgressInterval(id)
    items.value.splice(index, 1)
    target?.onClose?.(id)
  }

  const startTimer = (id: string, timeout: number, duration = timeout) => {
    const toast = items.value.find((item) => item.id === id)
    if (!toast) return

    if (toast.showProgress) {
      const startedAt = Date.now() - (duration - timeout)
      const intervalId = setInterval(() => {
        const liveToast = items.value.find((item) => item.id === id)
        if (!liveToast) {
          clearProgressInterval(id)
          return
        }

        const elapsed = Date.now() - startedAt
        const progress = Math.max(0, Math.min(100, (elapsed / duration) * 100))
        liveToast.progress = progress

        if (progress >= 100) {
          clearProgressInterval(id)
        }
      }, 50)

      progressIntervals.set(id, intervalId)
    }

    deadlines.set(id, Date.now() + timeout)
    const timerId = setTimeout(() => close(id), timeout)
    timers.set(id, timerId)
  }

  const pause = (id: string) => {
    const deadline = deadlines.get(id)
    if (deadline === undefined) return
    remaining.set(id, Math.max(0, deadline - Date.now()))
    clearTimer(id)
    clearProgressInterval(id)
  }
  const resume = (id: string) => {
    const left = remaining.get(id)
    const duration = items.value.find((item) => item.id === id)?.timeout
    if (left === undefined || !duration) return
    remaining.delete(id)
    startTimer(id, left, duration)
  }

  const notify = (options: ToastInput): string => {
    if (!isClient) return ""

    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
    // Also for options that are there but `undefined`
    const {
      timeout = defaultTimeout.value,
      position = defaultPosition.value,
      variant = defaultVariant.value
    } = options
    const toast: ToastItem = {
      id,
      timestamp: Date.now(),
      progress: 0,
      ...options,
      timeout,
      position,
      variant
    }

    while (items.value.length >= maxStack.value) {
      const oldest = items.value.shift()
      if (oldest) {
        remaining.delete(oldest.id)
        clearTimer(oldest.id)
        clearProgressInterval(oldest.id)
        oldest.onClose?.(oldest.id)
      }
    }

    items.value.push(toast)

    if (toast.timeout && toast.timeout > 0) {
      startTimer(id, toast.timeout)
    }

    return id
  }

  const success = (message: string, options?: ToastOptions): string =>
    notify({ type: "success", message, ...options })

  const error = (message: string, options?: ToastOptions): string =>
    notify({ type: "error", message, ...options })

  const warning = (message: string, options?: ToastOptions): string =>
    notify({ type: "warning", message, ...options })

  const info = (message: string, options?: ToastOptions): string =>
    notify({ type: "info", message, ...options })

  const update = (id: string, updates: ToastUpdate): void => {
    const index = items.value.findIndex((item) => item.id === id)
    if (index === -1) return

    const current = items.value[index]
    if (!current) return

    const merged: ToastItem = {
      ...current,
      ...updates,
      id: current.id,
      type: updates.type ?? current.type,
      message: updates.message ?? current.message
    }
    items.value[index] = merged

    if (updates.timeout !== undefined) {
      const paused = remaining.delete(id)
      clearTimer(id)
      clearProgressInterval(id)
      if (updates.timeout > 0) {
        items.value[index] = {
          ...merged,
          timestamp: Date.now(),
          progress: 0
        }
        if (paused) remaining.set(id, updates.timeout)
        else startTimer(id, updates.timeout)
      }
    }
  }

  const closeAll = (): void => {
    const closed = items.value
    items.value = []
    for (const item of closed) {
      remaining.delete(item.id)
      clearTimer(item.id)
      clearProgressInterval(item.id)
      item.onClose?.(item.id)
    }
  }

  const updateDefaults = (options: ToastDefaults): void => {
    if (options.timeout !== undefined) defaultTimeout.value = options.timeout
    if (options.position) defaultPosition.value = options.position
    if (options.variant) defaultVariant.value = options.variant
    if (options.maxStack !== undefined && options.maxStack > 0) maxStack.value = options.maxStack
  }

  const activeToasts: ComputedRef<readonly ToastItem[]> = computed(() => items.value)

  const byPosition: ComputedRef<(position: ToastPosition) => readonly ToastItem[]> = computed(
    () => {
      return (position: ToastPosition) =>
        items.value.filter((item) => (item.position || defaultPosition.value) === position)
    }
  )

  const getById = (id: string): ToastItem | undefined => items.value.find((item) => item.id === id)
  const exists = (id: string): boolean => items.value.some((item) => item.id === id)

  const store = {
    items: activeToasts,
    byPosition,
    getById,
    exists,
    notify,
    success,
    error,
    warning,
    info,
    update,
    pause,
    resume,
    close,
    closeAll,
    updateDefaults,
    install(app: App) {
      app.provide(TOAST_KEY, store)
      app.onUnmount(closeAll)
    }
  }
  return store
}

export const useToast = (): UseToastReturn => {
  const toast = inject(TOAST_KEY, null)
  if (!toast) throw new Error("Install createToast() on the Vue app before using useToast()")
  return toast
}
