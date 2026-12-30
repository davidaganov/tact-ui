import { computed, onScopeDispose, ref, shallowRef, watch } from "vue"
import type { TourOptions, TourState, TourStep } from "./types"

const resolveTarget = (step: TourStep) =>
  typeof step.target === "string" ? document.querySelector(step.target) : step.target()
const waitForTarget = async (step: TourStep, signal: AbortSignal) => {
  await step.beforeEnter?.(signal)
  while (!signal.aborted) {
    const target = resolveTarget(step)
    if (target?.isConnected) return target
    await new Promise<void>((done) => {
      const finish = () => {
        clearTimeout(timer)
        signal.removeEventListener("abort", finish)
        done()
      }
      const timer = setTimeout(finish, 50)
      signal.addEventListener("abort", finish, { once: true })
    })
  }
}
export const useTactTour = (options: TourOptions) => {
  const state = ref<TourState>("idle")
  const index = ref(-1)
  const step = computed(() => options.steps[index.value])
  const target = shallowRef<Element>()
  const running = computed(() => state.value === "active" || state.value === "resolving")
  let pending: AbortController | undefined
  const key = computed(
    () =>
      "tact-tour:" + JSON.stringify([options.tourId, options.version ?? 1, options.userKey ?? ""])
  )
  const disabled = ref(false)
  const preference = () => "tact-tours-disabled:" + JSON.stringify(options.userKey ?? "")
  const setDisabled = (value: boolean) => {
    disabled.value = value
    options.onDisable?.(value)
    if (value) skip()
    if (options.persist && typeof window !== "undefined")
      try {
        const store = options.storage ?? window.localStorage
        if (value) store.setItem(preference(), "1")
        else store.removeItem(preference())
      } catch (error) {
        options.onError?.(error)
      }
  }
  const progress = (value?: string | null) => {
    if (!options.persist || typeof window === "undefined") return
    try {
      const store = options.storage ?? window.localStorage
      if (value === undefined) return store.getItem(key.value)
      if (value === null) store.removeItem(key.value)
      else store.setItem(key.value, value)
    } catch (error) {
      options.onError?.(error)
    }
  }
  const stop = (result: TourState) => {
    pending?.abort()
    pending = undefined
    target.value = undefined
    state.value = result
    if (result === "completed" || result === "skipped") progress(null)
  }
  const close = () => stop("cancelled")
  const skip = () => stop("skipped")
  const reset = () => {
    stop("idle")
    index.value = -1
    progress(null)
  }
  const go = async (position: number, direction = 1) => {
    if (typeof document === "undefined") return
    pending?.abort()
    target.value = undefined
    state.value = "resolving"
    while (position >= 0 && position < options.steps.length) {
      index.value = position
      const item = options.steps[position]
      const controller = new AbortController()
      pending = controller
      const { signal } = controller
      const timeout = setTimeout(() => controller.abort(), Math.max(0, options.timeout ?? 3000))
      let element: Element | undefined
      try {
        element = await Promise.race([
          waitForTarget(item, signal),
          new Promise<undefined>((done) =>
            signal.addEventListener("abort", () => done(undefined), { once: true })
          )
        ])
      } catch (error) {
        if (!signal.aborted) options.onError?.(error)
      } finally {
        clearTimeout(timeout)
      }
      if (pending !== controller) return
      if (element?.isConnected && !signal.aborted) {
        if (options.scrollIntoView !== false)
          element.scrollIntoView?.({ block: "nearest", inline: "nearest" })
        target.value = element
        state.value = "active"
        progress(item.id)
        return
      }
      if (item.onMissing === "cancel") return close()
      position += direction
    }
    stop("skipped")
  }
  const start = (id?: string) => {
    if (options.disabled) return
    if (options.persist && typeof window !== "undefined")
      try {
        disabled.value = (options.storage ?? window.localStorage).getItem(preference()) === "1"
      } catch (error) {
        options.onError?.(error)
      }
    if (disabled.value) {
      stop("skipped")
      return
    }
    const saved = id ?? progress()
    return go(
      Math.max(
        0,
        options.steps.findIndex((item) => item.id === saved)
      )
    )
  }
  const next = () => {
    if (running.value)
      return index.value + 1 >= options.steps.length ? stop("completed") : go(index.value + 1)
  }
  const back = () => {
    if (running.value && index.value > 0) return go(index.value - 1, -1)
  }
  watch(
    () => options.disabled,
    (value) => {
      if (value && running.value) close()
    }
  )
  watch(key, () => {
    disabled.value = false
    if (running.value) close()
  })
  watch(
    () => options.steps,
    () => {
      if (running.value) void go(index.value)
    }
  )
  watch(target, (element, _, cleanup) => {
    if (!element) return
    const observer = new MutationObserver(() => {
      if (element.isConnected || element !== target.value) return
      if (step.value?.onMissing === "cancel") close()
      else void go(index.value + 1)
    })
    observer.observe(document.documentElement, { childList: true, subtree: true })
    cleanup(() => observer.disconnect())
  })
  onScopeDispose(() => {
    pending?.abort()
    pending = undefined
  })
  return {
    setDisabled,
    disabled,
    state,
    index,
    step,
    target,
    running,
    start,
    next,
    back,
    close,
    skip,
    reset
  }
}
