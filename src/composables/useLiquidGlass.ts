import {
  type ComponentPublicInstance,
  computed,
  onActivated,
  onBeforeUnmount,
  onMounted,
  type Ref,
  ref,
  watch
} from "vue"
import type * as LiquidGlass from "../lib/liquidGlass"

let filterSeq = 0

type LiquidGlassModule = typeof LiquidGlass
let modulePromise: Promise<LiquidGlassModule> | null = null

const loadEngine = () => {
  if (!modulePromise) modulePromise = import("../lib/liquidGlass")
  return modulePromise
}

export interface UseLiquidGlassOptions {
  mode?: "panel" | "lens" | "range" | "indicator"
  active?: Ref<boolean>
  magnify?: boolean
}

export function useLiquidGlass(
  target: Ref<HTMLElement | null>,
  options: UseLiquidGlassOptions = {}
) {
  const mode = options.mode ?? "panel"
  const surface = mode === "panel"
  const filterId = `tact-lg-${++filterSeq}`
  const activeUrl = ref<string | null>(null)
  const glassEnabled = ref(false)
  let observer: ResizeObserver | null = null
  let mutationObserver: MutationObserver | null = null
  let frame = 0
  let engine: LiquidGlassModule | null = null
  let disposed = false
  let lastSig = ""

  const clear = () => {
    lastSig = ""
    activeUrl.value = null
    engine?.removeLiquidGlassFilter(filterId)
  }

  const sync = async () => {
    if (disposed) return
    const el = target.value
    if (!el) {
      glassEnabled.value = false
      clear()
      return
    }
    // KeepAlive detaches the scene. Reading its missing theme tokens would
    // hide the thumb and prevent ResizeObserver from detecting its return.
    if (!el.isConnected) {
      clear()
      return
    }
    const cs = getComputedStyle(el)
    const refraction = parseFloat(cs.getPropertyValue("--ui-glass-refraction").trim()) || 0
    glassEnabled.value = cs.getPropertyValue("--ui-glass-enabled").trim() === "1"

    if (!glassEnabled.value || refraction <= 0 || (options.active && !options.active.value)) {
      clear()
      return
    }

    if (!engine) {
      engine = await loadEngine()
      if (disposed || target.value !== el || !el.isConnected) return
    }
    if (!engine.supportsSvgBackdropFilter()) {
      clear()
      return
    }

    // A tab can change width on every animation frame. Rebuild the optical
    // map once the width settles, keeping the previous lens in the meantime.
    if (
      mode === "indicator" &&
      activeUrl.value &&
      el
        .getAnimations?.()
        .some((a) => "transitionProperty" in a && a.transitionProperty === "width")
    ) {
      schedule()
      return
    }
    const rawW = el.offsetWidth || el.getBoundingClientRect().width
    const rawH = el.offsetHeight || el.getBoundingClientRect().height
    const width = Math.round(rawW)
    const height = Math.round(rawH)
    const minSize = mode === "panel" ? 24 : 12
    if (
      width < minSize ||
      height < minSize ||
      width > 960 ||
      height > 512 ||
      width * height > 200000
    ) {
      clear()
      return
    }

    const radius = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, Math.min(width, height) / 2)
    const panelFilter = surface ? cs.getPropertyValue("--ui-panel-filter") : ""
    const sig = `${width}x${height}:${Math.round(radius)}:${refraction.toFixed(2)}:${panelFilter}`
    if (sig === lastSig && activeUrl.value) return
    lastSig = sig

    let ok: boolean
    if (!surface) {
      const indicator = mode === "indicator"
      const range = mode === "range"
      const bezel = Math.max(8, Math.round(Math.min(width, height) * 0.48))
      ok = engine.upsertLiquidGlassFilter(filterId, {
        width,
        height,
        radius,
        bezel,
        thickness: Math.round(Math.min(width, height) * (indicator ? 0.19 : 0.46)),
        refractiveIndex: 1.45,
        range,
        specularOpacity: range || indicator ? 0.42 : 0.58,
        specularSaturation: range || indicator ? 1.35 : 2.2,
        blur: 0,
        strength: Math.min(1.5, refraction) * (indicator ? 0.48 : 1),
        magnify: options.magnify ?? false,
        magnifyingScale: height * (indicator ? 0.085 : 0.22) * refraction,
        dpr: range ? 5 : 2
      })
    } else {
      const blurMatch = panelFilter.match(/blur\(([\d.]+)px\)/)
      const rawBlur = blurMatch ? parseFloat(blurMatch[1]!) : 24
      const svgBlur = Math.min(12, rawBlur * 0.48)
      const bezel = Math.max(4, Math.min(12, Math.round(radius * 0.8)))
      ok = engine.upsertLiquidGlassFilter(filterId, {
        width,
        height,
        radius,
        bezel,
        thickness: bezel * 1.2,
        refractiveIndex: 1.45,
        specularOpacity: 0.38,
        specularSaturation: 1.6,
        blur: svgBlur,
        strength: Math.min(1.3, refraction * 0.7),
        dpr: 1
      })
    }

    activeUrl.value = ok ? `url(#${filterId})` : null
  }

  const schedule = () => {
    if (disposed || typeof requestAnimationFrame === "undefined") return
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      void sync()
    })
  }

  if (options.active) {
    watch(options.active, schedule)
  }

  const observeScope = () => {
    if (!mutationObserver) return
    mutationObserver.disconnect()
    if (!target.value) return
    const scope =
      target.value.closest("[data-ui-scope], [data-ui-glass-scope]") ?? document.documentElement
    mutationObserver.observe(scope, { attributes: true, attributeFilter: ["style", "class"] })
  }

  // Only the travelling lens passes over the labels. At rest the text is
  // painted above the glass at native resolution.
  const motion = (event: TransitionEvent) => {
    if (event.propertyName !== "left" || event.target !== target.value) return
    target.value?.toggleAttribute("data-ui-travelling", event.type === "transitionrun")
  }
  watch(target, (next, prev, onCleanup) => {
    if (mode === "indicator" && next) {
      const events = ["transitionrun", "transitionend", "transitioncancel"] as const
      for (const name of events) next.addEventListener(name, motion)
      onCleanup(() => {
        for (const name of events) next.removeEventListener(name, motion)
      })
    }
    if (prev && observer) observer.unobserve(prev)
    if (next && observer) observer.observe(next)
    observeScope()
    schedule()
  })

  onMounted(() => {
    if (typeof window === "undefined") return
    schedule()
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(schedule)
      if (target.value) observer.observe(target.value)
    }
    if (typeof MutationObserver !== "undefined") {
      mutationObserver = new MutationObserver(schedule)
      observeScope()
    }
  })

  onActivated(() => {
    observeScope()
    schedule()
  })

  onBeforeUnmount(() => {
    disposed = true
    if (frame) cancelAnimationFrame(frame)
    observer?.disconnect()
    mutationObserver?.disconnect()
    clear()
  })

  const glassStyle = computed((): Record<string, string> | undefined =>
    activeUrl.value
      ? mode === "indicator"
        ? { "--ui-travel-filter": activeUrl.value }
        : {
            backdropFilter: activeUrl.value,
            WebkitBackdropFilter: activeUrl.value
          }
      : undefined
  )

  return { glassStyle, isLiquidGlass: glassEnabled, refreshGlass: schedule }
}

// Reka exposes the rendered node through $el, including inside a portal.
type Surface = HTMLElement | ComponentPublicInstance | null
export const useGlassSurface = () => {
  const surface = ref<Surface>(null)
  const target = computed(() => {
    const value = surface.value
    const node: unknown = value && "$el" in value ? value.$el : value
    return typeof HTMLElement !== "undefined" && node instanceof HTMLElement ? node : null
  })
  const { glassStyle } = useLiquidGlass(target, { mode: "panel" })
  return { surface, glassStyle }
}
