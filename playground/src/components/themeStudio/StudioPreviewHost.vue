<script setup lang="ts">
import { computed, onMounted, onUnmounted, shallowRef } from "vue"
import { isUiThemeOptions, resolveUiTheme, TactProvider, TactScrollBlock } from "../../../../src"
import { resolveUiKitLocale } from "../../../../src/locales"
import {
  isStudioComponent,
  STUDIO_PREVIEW_ESCAPE,
  STUDIO_PREVIEW_PICK,
  STUDIO_PREVIEW_QUERY,
  STUDIO_PREVIEW_READY,
  STUDIO_PREVIEW_UPDATE,
  type StudioComponent,
  type StudioPickedComponent,
  type StudioPreviewProps,
  studioScenes
} from "./previewProtocol"
import StudioApplication from "./StudioApplication.vue"
import StudioCards from "./StudioCards.vue"

const AUTO_MATCHERS: readonly [string, StudioComponent][] = [
  ["[data-ui-button]", "Button"],
  ["[role='switch']", "Switch"],
  ["[role='checkbox']", "Checkbox"],
  ["[role='tablist']", "TabStrip"],
  ["[role='menubar']", "Menubar"],
  ["[role='tree']", "Tree"],
  ["[role='toolbar']", "Toolbar"],
  ["[role='alert']", "Alert"],
  ["[role='progressbar']", "ProgressBar"],
  ["[role='slider']", "Range"],
  ["[role='combobox']", "Select"],
  ["[data-ui-panel='dialog']", "Dialog"],
  ["[data-ui-panel='dropdown']", "Dropdown"],
  ["textarea", "Textarea"],
  ["input:not([type='checkbox']):not([type='radio'])", "Input"],
  ["table", "DataTable"],
  ["[data-ui-card], [data-ui-panel='card']", "Card"]
]

const model = shallowRef<StudioPreviewProps>({
  theme: resolveUiTheme({ preset: "minimal" }),
  scheme: "light",
  scene: "cards"
})
const ready = shallowRef(false)
const hoveredInspect = shallowRef<{
  name: StudioComponent
  rect: { top: number; left: number; width: number; height: number }
  meta: string
  placeBelow: boolean
} | null>(null)

const sceneComponents = {
  cards: StudioCards,
  application: StudioApplication
}
const scene = computed(() => sceneComponents[model.value.scene])
const kitLocale = computed(() => resolveUiKitLocale(model.value.lang ?? "en"))

function resolveInspectTarget(
  target: EventTarget | null
): { el: HTMLElement; name: StudioComponent } | null {
  if (!model.value.inspect || !(target instanceof Element)) return null

  const explicit = target.closest<HTMLElement>("[data-inspect-component]")
  if (explicit) {
    const explicitName = explicit.getAttribute("data-inspect-component")
    if (isStudioComponent(explicitName)) {
      // If the user hovers a specific control inside a layout container, prefer that inner control
      if (["Card", "TopNav", "HeroSection", "PricingCard", "Splitter"].includes(explicitName)) {
        for (const [selector, name] of AUTO_MATCHERS) {
          if (name === explicitName || name === "Card") continue
          const inner = target.closest<HTMLElement>(selector)
          if (inner && explicit.contains(inner)) return { el: inner, name }
        }
      }
      return { el: explicit, name: explicitName }
    }
  }

  for (const [selector, name] of AUTO_MATCHERS) {
    const match = target.closest<HTMLElement>(selector)
    if (match) return { el: match, name }
  }
  return null
}

function measureElement(el: HTMLElement, component: StudioComponent): StudioPickedComponent {
  const rect = el.getBoundingClientRect()
  const cs = getComputedStyle(el)
  return {
    component,
    width: Math.round(rect.width),
    height: Math.round(rect.height),
    radius: cs.borderTopLeftRadius || "0px",
    fontSize: cs.fontSize || "14px",
    background: cs.backgroundColor || "transparent",
    color: cs.color || "",
    borderColor: cs.borderTopColor || "transparent"
  }
}

function receive(event: MessageEvent) {
  if (event.origin !== window.location.origin || event.source !== window.parent) return
  const data = event.data
  if (
    data?.type !== STUDIO_PREVIEW_UPDATE ||
    !isUiThemeOptions(data.theme) ||
    !studioScenes.includes(data.scene) ||
    (data.scheme !== "light" && data.scheme !== "dark")
  )
    return
  if (!data.inspect) hoveredInspect.value = null
  const nextTheme = resolveUiTheme(data.theme)
  model.value = {
    theme: nextTheme,
    scheme: data.scheme,
    scene: data.scene,
    components: data.components,
    tokens: data.tokens,
    inspect: data.inspect === true,
    lang: data.lang === "ru" ? "ru" : "en"
  }
  ready.value = true
  document.documentElement.lang = model.value.lang ?? "en"
}

function inspectClick(event: MouseEvent | KeyboardEvent) {
  if (event instanceof KeyboardEvent) {
    if (event.key === "Escape" && model.value.inspect) {
      hoveredInspect.value = null
      window.parent.postMessage({ type: STUDIO_PREVIEW_ESCAPE }, window.location.origin)
      return
    }
    if (event.key !== "Enter" && event.key !== " ") return
  }
  const hit = resolveInspectTarget(event.target)
  if (!hit) return
  event.preventDefault()
  event.stopImmediatePropagation()
  const payload = measureElement(hit.el, hit.name)
  window.parent.postMessage({ type: STUDIO_PREVIEW_PICK, ...payload }, window.location.origin)
}

function inspectPointerDown(event: PointerEvent) {
  if (!resolveInspectTarget(event.target)) return
  // Keep Reka triggers inert in inspect mode; they may open on pointerdown.
  event.preventDefault()
  event.stopImmediatePropagation()
}

function inspectPointerMove(event: PointerEvent) {
  const hit = resolveInspectTarget(event.target)
  if (!hit) {
    hoveredInspect.value = null
    return
  }
  const rect = hit.el.getBoundingClientRect()
  const cs = getComputedStyle(hit.el)
  const radius =
    cs.borderTopLeftRadius && cs.borderTopLeftRadius !== "0px"
      ? ` · r ${cs.borderTopLeftRadius}`
      : ""
  hoveredInspect.value = {
    name: hit.name,
    rect: {
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height
    },
    meta: `${Math.round(rect.width)}×${Math.round(rect.height)}${radius}`,
    placeBelow: rect.top < 36
  }
}

function inspectClear() {
  hoveredInspect.value = null
}

onMounted(() => {
  if (window.parent === window) {
    const params = new URLSearchParams(window.location.search)
    if (params.get(STUDIO_PREVIEW_QUERY) === "glass") {
      model.value = {
        theme: resolveUiTheme({ preset: "glass" }),
        scheme: params.get("scheme") === "dark" ? "dark" : "light",
        scene: "cards",
        lang: params.get("lang") === "ru" ? "ru" : "en"
      }
      document.documentElement.lang = model.value.lang ?? "en"
    }
    ready.value = true
  }
  window.addEventListener("message", receive)
  window.addEventListener("click", inspectClick, true)
  window.addEventListener("keydown", inspectClick, true)
  window.addEventListener("pointerdown", inspectPointerDown, true)
  window.addEventListener("pointermove", inspectPointerMove, true)
  window.addEventListener("scroll", inspectClear, true)
  document.addEventListener("pointerleave", inspectClear)
  window.parent.postMessage({ type: STUDIO_PREVIEW_READY }, window.location.origin)
})
onUnmounted(() => {
  window.removeEventListener("message", receive)
  window.removeEventListener("click", inspectClick, true)
  window.removeEventListener("keydown", inspectClick, true)
  window.removeEventListener("pointerdown", inspectPointerDown, true)
  window.removeEventListener("pointermove", inspectPointerMove, true)
  window.removeEventListener("scroll", inspectClear, true)
  document.removeEventListener("pointerleave", inspectClear)
})
</script>

<template>
  <tact-provider
    v-if="ready"
    v-bind="model.theme"
    :scheme="model.scheme"
    :components="model.components"
    :tokens="model.tokens"
    :locale="kitLocale"
  >
    <main
      :data-studio-scene="model.scene"
      :data-preview-scheme="model.scheme"
      :data-preview-inspect="model.inspect || undefined"
      class="ui-background relative h-dvh overflow-hidden bg-background text-fg"
    >
      <tact-scroll-block
        class="h-full"
        data-studio-preview-scroll
        type="hover"
      >
        <div class="min-w-0 pr-2.5">
          <transition
            name="studio-scene"
            mode="out-in"
          >
            <keep-alive>
              <component
                :is="scene"
                :key="model.scene"
                :lang="model.lang ?? 'en'"
              />
            </keep-alive>
          </transition>
        </div>
      </tact-scroll-block>

      <div
        v-if="model.inspect && hoveredInspect"
        class="pointer-events-none fixed z-50 rounded-md bg-primary/8 ring-2 ring-primary transition-[top,left,width,height] duration-75"
        :style="{
          top: hoveredInspect.rect.top + 'px',
          left: hoveredInspect.rect.left + 'px',
          width: hoveredInspect.rect.width + 'px',
          height: hoveredInspect.rect.height + 'px'
        }"
      >
        <div
          class="bg-fg-900 text-surface shadow-3 absolute left-0 flex items-center gap-2 rounded-md px-2 py-0.5 text-[11px] whitespace-nowrap"
          :class="hoveredInspect.placeBelow ? 'top-full mt-1.5' : '-top-7'"
        >
          <span class="font-semibold">Tact{{ hoveredInspect.name }}</span>
          <span class="opacity-75 font-mono text-[10px]">{{ hoveredInspect.meta }}</span>
        </div>
      </div>
    </main>
  </tact-provider>
</template>

<style>
html,
body {
  scrollbar-gutter: auto;
  overflow: hidden;
  background: var(--ui-bg);
}

[data-preview-inspect] {
  cursor: crosshair;
}

.studio-scene-enter-active,
.studio-scene-leave-active {
  transition:
    opacity var(--ui-dur-fast, 160ms) var(--ui-ease, cubic-bezier(0.22, 1, 0.36, 1)),
    transform var(--ui-dur-fast, 160ms) var(--ui-ease, cubic-bezier(0.22, 1, 0.36, 1));
}

.studio-scene-enter-from,
.studio-scene-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

@media (prefers-reduced-motion: reduce) {
  .studio-scene-enter-active,
  .studio-scene-leave-active {
    transition: none;
  }
}
</style>
