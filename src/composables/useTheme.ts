import {
  computed,
  effectScope,
  getCurrentScope,
  nextTick,
  onMounted,
  onScopeDispose,
  ref,
  watch
} from "vue"
import type { ThemeMode, UseThemeOptions } from "../types"
import { isHydrating } from "./isHydrating"

const DEFAULT_ACCENT = "#7251b5"
const DEFAULT_STORAGE_KEY = "tact-ui:theme"
const DEFAULT_TRANSITION_DURATION = 420

const MODES: readonly unknown[] = ["light", "dark", "system"] satisfies ThemeMode[]

interface StoredThemeState {
  mode?: ThemeMode
  accent?: string
}

const isClient = () => typeof window !== "undefined" && typeof document !== "undefined"

const isThemeMode = (value: unknown): value is ThemeMode => MODES.includes(value)

const isColor = (value: unknown): value is string =>
  typeof value === "string" &&
  (/^#[0-9a-f]{3,8}$/i.test(value) ||
    (typeof CSS !== "undefined" && Boolean(CSS.supports?.("color", value))))

const readStoredTheme = (storageKey: string | false): StoredThemeState => {
  if (!storageKey) return {}
  try {
    const { mode, accent } = JSON.parse(window.localStorage.getItem(storageKey) ?? "{}")
    return {
      mode: isThemeMode(mode) ? mode : undefined,
      accent: isColor(accent) ? accent : undefined
    }
  } catch {
    return {}
  }
}

const writeStoredTheme = (storageKey: string | false, state: StoredThemeState) => {
  if (!storageKey) return
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

const disableTransitionsBriefly = () => {
  const root = document.documentElement
  root.classList.add("ui-theme-transitioning")
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.classList.remove("ui-theme-transitioning")
    })
  })
}

const createThemeState = (options: UseThemeOptions) => {
  const { defaultMode = "light", defaultAccent = DEFAULT_ACCENT } = options
  const { storageKey = DEFAULT_STORAGE_KEY, applyAccent = true } = options

  const mode = ref<ThemeMode>(defaultMode)
  const accent = ref(defaultAccent)
  const systemDark = ref(false)
  const isDark = computed(() =>
    mode.value === "system" ? systemDark.value : mode.value === "dark"
  )

  const applyToDom = () => {
    const root = document.documentElement
    root.classList.toggle("dark", isDark.value)
    if (!applyAccent) return
    root.style.setProperty(
      "--ui-primary",
      isDark.value ? `color-mix(in srgb, ${accent.value} 78%, #ffffff)` : accent.value
    )
  }

  let stop: (() => void) | undefined

  /** Restores the saved theme and keeps `<html>`, the storage and the system preference in sync. */
  const start = () => {
    if (stop || !isClient()) return

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const stored = readStoredTheme(storageKey)
    systemDark.value = mediaQuery.matches
    mode.value = stored.mode ?? mode.value
    accent.value = stored.accent ?? accent.value
    applyToDom()

    const handleMediaChange = (event: MediaQueryListEvent) => {
      systemDark.value = event.matches
    }
    mediaQuery.addEventListener("change", handleMediaChange)

    // Detached: the state outlives the component that happened to create it
    const scope = effectScope(true)
    scope.run(() => {
      watch([isDark, accent], applyToDom, { flush: "sync" })
      watch([mode, accent], () => {
        writeStoredTheme(storageKey, { mode: mode.value, accent: accent.value })
      })
    })

    stop = () => {
      mediaQuery.removeEventListener("change", handleMediaChange)
      scope.stop()
    }
  }

  return { options, mode, accent, isDark, defaultAccent, start, stop: () => stop?.() }
}

// The theme lives on `<html>`, so all calls in a document share one state. Never set on the server,
// where it would leak between requests.
let shared: ReturnType<typeof createThemeState> | undefined
let sharedUsers = 0

const acquireThemeState = (options: UseThemeOptions) => {
  if (!isClient()) return createThemeState(options)

  const state = (shared ??= createThemeState(options))
  sharedUsers += 1
  if (getCurrentScope()) {
    onScopeDispose(() => {
      sharedUsers -= 1
      if (sharedUsers > 0) return
      state.stop()
      shared = undefined
    })
  }

  // The server does not know the saved theme, so hydration starts with the defaults it rendered
  if (isHydrating()) onMounted(state.start)
  else state.start()
  return state
}

/**
 * Runs a theme update inside a circular View Transition expanding from the pointer event
 * (or top-center when no event is provided), falling back gracefully when unsupported.
 */
export const runThemeTransition = async (
  update: () => void,
  event?: MouseEvent,
  options: { animate?: boolean; duration?: number } = {}
) => {
  const animate = options.animate ?? true
  const duration = options.duration ?? DEFAULT_TRANSITION_DURATION

  if (!isClient()) {
    update()
    return
  }

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
  const startViewTransition = document.startViewTransition?.bind(document)

  if (!animate || !startViewTransition || prefersReducedMotion) {
    disableTransitionsBriefly()
    update()
    return
  }

  const x = event?.clientX ?? window.innerWidth / 2
  const y = event?.clientY ?? 0
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  )

  document.documentElement.classList.add("ui-theme-transitioning")

  const transition = startViewTransition(async () => {
    update()
    await nextTick()
  })

  try {
    await transition.ready
    document.documentElement.animate(
      {
        clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${maxRadius}px at ${x}px ${y}px)`]
      },
      {
        duration,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        pseudoElement: "::view-transition-new(root)"
      }
    )
    await transition.finished
  } catch {
    // The browser skips a transition when a newer one starts; the theme itself is already applied
  } finally {
    document.documentElement.classList.remove("ui-theme-transitioning")
  }
}

/**
 * Light, dark and system theme with a custom accent. All calls share one theme:
 * the first active call sets the options and later calls may omit them.
 */
export const useTheme = (options: UseThemeOptions = {}) => {
  const state = acquireThemeState(options)
  const { mode, accent, isDark, defaultAccent } = state
  const animate = options.animate ?? state.options.animate ?? true
  const transitionDuration =
    options.transitionDuration ?? state.options.transitionDuration ?? DEFAULT_TRANSITION_DURATION

  const runTransition = (update: () => void, event?: MouseEvent) =>
    runThemeTransition(update, event, { animate, duration: transitionDuration })

  const setTheme = (nextMode: ThemeMode, event?: MouseEvent) => {
    state.start()
    if (mode.value === nextMode) return
    void runTransition(() => {
      mode.value = nextMode
    }, event)
  }

  const toggleTheme = (event?: MouseEvent) => {
    state.start()
    setTheme(isDark.value ? "light" : "dark", event)
  }

  const setAccent = (hex: string, event?: MouseEvent) => {
    state.start()
    if (accent.value.toLowerCase() === hex.toLowerCase()) return
    const update = () => {
      accent.value = hex
    }
    if (event) void runTransition(update, event)
    else update()
  }

  const resetAccent = (event?: MouseEvent) => {
    setAccent(defaultAccent, event)
  }

  return {
    mode,
    isDark,
    accent,
    defaultAccent,
    setTheme,
    toggleTheme,
    setAccent,
    resetAccent
  }
}
