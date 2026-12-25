import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue"
import type { ThemeMode, UseThemeOptions } from "../types"

const DEFAULT_ACCENT = "#7251b5"
const DEFAULT_STORAGE_KEY = "pure-ui:theme"
const DEFAULT_TRANSITION_DURATION = 420

interface StoredThemeState {
  mode?: ThemeMode
  accent?: string
}

const isClient = () => typeof window !== "undefined" && typeof document !== "undefined"

const getSystemDark = () => {
  if (!isClient()) return false
  return window.matchMedia("(prefers-color-scheme: dark)").matches
}

const readStoredTheme = (storageKey: string | false): StoredThemeState => {
  if (!isClient() || !storageKey) return {}
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as StoredThemeState
    return parsed && typeof parsed === "object" ? parsed : {}
  } catch {
    return {}
  }
}

const writeStoredTheme = (storageKey: string | false, state: StoredThemeState) => {
  if (!isClient() || !storageKey) return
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

export const useTheme = (options: UseThemeOptions = {}) => {
  const defaultMode = options.defaultMode ?? "light"
  const defaultAccent = options.defaultAccent ?? DEFAULT_ACCENT
  const storageKey = options.storageKey === undefined ? DEFAULT_STORAGE_KEY : options.storageKey
  const animate = options.animate ?? true
  const transitionDuration = options.transitionDuration ?? DEFAULT_TRANSITION_DURATION

  const stored = readStoredTheme(storageKey)
  const mode = ref<ThemeMode>(stored.mode ?? defaultMode)
  const accent = ref<string>(stored.accent ?? defaultAccent)
  const systemDark = ref<boolean>(getSystemDark())

  const isDark = computed(() =>
    mode.value === "system" ? systemDark.value : mode.value === "dark"
  )

  const applyToDom = (dark: boolean, accentHex: string) => {
    if (!isClient()) return
    const root = document.documentElement
    root.classList.toggle("dark", dark)
    if (options.applyAccent === false) return
    const primary = dark ? `color-mix(in srgb, ${accentHex} 78%, #ffffff)` : accentHex
    root.style.setProperty("--ui-primary", primary)
  }

  const runTransition = async (update: () => void, event?: MouseEvent) => {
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
          duration: transitionDuration,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)"
        }
      )
      await transition.finished
    } finally {
      document.documentElement.classList.remove("ui-theme-transitioning")
    }
  }

  const setTheme = (nextMode: ThemeMode, event?: MouseEvent) => {
    if (mode.value === nextMode) return
    void runTransition(() => {
      mode.value = nextMode
      applyToDom(isDark.value, accent.value)
    }, event)
  }

  const toggleTheme = (event?: MouseEvent) => {
    setTheme(isDark.value ? "light" : "dark", event)
  }

  const setAccent = (hex: string, event?: MouseEvent) => {
    if (accent.value.toLowerCase() === hex.toLowerCase()) return
    if (event) {
      void runTransition(() => {
        accent.value = hex
        applyToDom(isDark.value, hex)
      }, event)
      return
    }
    accent.value = hex
    applyToDom(isDark.value, hex)
  }

  const resetAccent = (event?: MouseEvent) => {
    setAccent(defaultAccent, event)
  }

  watch([mode, accent], ([nextMode, nextAccent]) => {
    writeStoredTheme(storageKey, { mode: nextMode, accent: nextAccent })
  })

  watch(accent, (nextAccent) => {
    applyToDom(isDark.value, nextAccent)
  })

  let cleanup: (() => void) | undefined
  onMounted(() => {
    systemDark.value = getSystemDark()
    applyToDom(isDark.value, accent.value)

    if (!isClient()) return
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
    const handleMediaChange = (e: MediaQueryListEvent) => {
      systemDark.value = e.matches
      if (mode.value === "system") {
        applyToDom(e.matches, accent.value)
      }
    }
    mediaQuery.addEventListener("change", handleMediaChange)
    cleanup = () => mediaQuery.removeEventListener("change", handleMediaChange)
  })
  onUnmounted(() => cleanup?.())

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
