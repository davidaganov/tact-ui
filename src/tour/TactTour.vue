<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  useId,
  useTemplateRef,
  watch
} from "vue"
import { X } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import { useModalLayer } from "../composables/useModalLayer"
import { outlineRadius } from "./geometry"
import messages from "./messages.json"
import type { TourState, TourStep, TourStorage } from "./types"
import { useTactTour } from "./useTactTour"

const props = withDefaults(
  defineProps<{
    tourId: string
    steps: readonly TourStep[]
    version?: number | string
    userKey?: string
    persist?: boolean
    storage?: TourStorage
    timeout?: number
    scrollIntoView?: boolean
    showProgress?: boolean
    disabled?: boolean
    showDisable?: boolean
    animated?: boolean
    duration?: number
    showSkip?: boolean
    closeOnOverlay?: boolean
    padding?: number
    width?: string
    ui?: Partial<Record<"panel" | "overlay" | "title" | "description" | "actions", string>>
  }>(),
  {
    scrollIntoView: true,
    showProgress: true,
    showSkip: false,
    padding: 4,
    animated: true,
    duration: 300,
    showDisable: true,
    width: "22rem",
    timeout: 3000,
    version: 1,
    userKey: "",
    storage: undefined,
    ui: undefined
  }
)
const open = defineModel<boolean>({ default: false })
const emit = defineEmits<{
  disable: [disabled: boolean]
  state: [value: TourState]
  change: [step: TourStep, index: number]
  error: [error: unknown]
}>()
const { messages: dictionary, portalTarget } = useAddonConfig("tour", messages)
const labels = computed(() => dictionary.value.tour ?? messages.en)
const tour = useTactTour({
  get disabled() {
    return props.disabled
  },
  onDisable: (value) => emit("disable", value),
  get steps() {
    return props.steps
  },
  get tourId() {
    return props.tourId
  },
  get version() {
    return props.version
  },
  get userKey() {
    return props.userKey
  },
  get persist() {
    return props.persist
  },
  get storage() {
    return props.storage
  },
  get timeout() {
    return props.timeout
  },
  get scrollIntoView() {
    return props.scrollIntoView
  },
  onError: (error) => emit("error", error)
})
const { running, state, index, close, next, back, skip, reset, setDisabled } = tour
const start = async (id?: string) => {
  await tour.start(id)
  if (!running.value) open.value = false
}
const target = computed<Element | undefined>((previous) =>
  running.value ? (tour.target.value ?? previous) : undefined
)
const step = computed<TourStep | undefined>((previous) =>
  tour.target.value ? tour.step.value : previous
)
const layer = useModalLayer(running)
const portal = useTemplateRef<HTMLElement>("portal")
const modal = computed(() => target.value?.closest<HTMLElement>("[data-ui-modal]"))
const panel = useTemplateRef<HTMLElement>("panel")
const titleId = useId()
const path = ref("")
const outline = ref({ left: "", top: "", width: "", height: "", borderRadius: "" })
const position = ref({ left: "0px", top: "0px", visibility: "hidden" as "hidden" | "visible" })
const interactive = computed(() => step.value?.interactive || step.value?.advanceOnClick)
const last = computed(() => index.value === props.steps.length - 1)
let previous: HTMLElement | null = null
const positionPanel = () => {
  const card = panel.value
  if (!target.value || !card) return
  const r = target.value.getBoundingClientRect(),
    pad = step.value?.padding ?? props.padding
  const l = r.left - pad,
    t = r.top - pad,
    b = r.bottom + pad,
    right = r.right + pad
  const w = window.innerWidth,
    h = window.innerHeight
  outline.value = {
    left: l + "px",
    top: t + "px",
    width: right - l + "px",
    height: b - t + "px",
    borderRadius: step.value?.radius ?? outlineRadius(target.value, r, pad)
  }
  path.value = "M0 0H" + w + "V" + h + "H0Z M" + l + " " + t + "H" + right + "V" + b + "H" + l + "Z"
  const { width, height } = card.getBoundingClientRect()
  const cx = (l + right - width) / 2,
    cy = (t + b - height) / 2
  const candidates = {
    bottom: [cx, b + 12],
    top: [cx, t - height - 12],
    right: [right + 12, cy],
    left: [l - width - 12, cy]
  }
  const clamp = (v: number, max: number) => Math.max(10, Math.min(max - 10, v))
  const choices = [candidates[step.value?.side ?? "bottom"], ...Object.values(candidates)].map(
    ([x, y]) => [clamp(x, w - width), clamp(y, h - height)]
  )
  const [x, y] =
    choices.find(([x, y]) => x >= right || x + width <= l || y >= b || y + height <= t) ??
    choices[0]
  position.value = { left: x + "px", top: y + "px", visibility: "visible" }
}
const keydown = (event: KeyboardEvent) => {
  if (event.key === "Escape") {
    event.preventDefault()
    event.stopImmediatePropagation()
    close()
    return
  }
  if (event.key !== "Tab" || !panel.value) return
  const focusable =
    "button:not(:disabled),a[href],input:not(:disabled),select,textarea,[tabindex]:not([tabindex='-1'])"
  const items = [...panel.value.querySelectorAll<HTMLElement>(focusable)]
  const el = target.value
  if (interactive.value && el instanceof HTMLElement)
    items.push(
      ...(el.matches(focusable) ? [el] : []),
      ...el.querySelectorAll<HTMLElement>(focusable)
    )
  const current = items.findIndex((item) => item === document.activeElement)
  event.preventDefault()
  const i = event.shiftKey
    ? current <= 0
      ? items.length - 1
      : current - 1
    : (current + 1) % items.length
  items[i]?.focus()
}
const restore = () => {
  previous?.focus({ preventScroll: true })
  previous = null
}
watch(
  running,
  (active, _, cleanup) => {
    open.value = active
    if (!active) {
      restore()
      return
    }
    previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    document.addEventListener("keydown", keydown, true)
    cleanup(() => document.removeEventListener("keydown", keydown, true))
  },
  { flush: "sync" }
)
watch(state, (value) => emit("state", value))
watch(open, (value) => {
  if (value && !running.value) void start()
  else if (!value && running.value) close()
})
watch(
  [target, step],
  ([el], _, cleanup) => {
    if (!el || !panel.value || !step.value) return
    if (modal.value) portal.value?.showPopover?.()
    positionPanel()
    void nextTick(() => {
      if (el === target.value) panel.value?.focus({ preventScroll: true })
    })
    const resize = new ResizeObserver(positionPanel)
    resize.observe(el)
    resize.observe(panel.value)
    window.addEventListener("scroll", positionPanel, true)
    window.addEventListener("resize", positionPanel)
    if (step.value.advanceOnClick) el.addEventListener("click", next)
    cleanup(() => {
      resize.disconnect()
      window.removeEventListener("scroll", positionPanel, true)
      window.removeEventListener("resize", positionPanel)
      el.removeEventListener("click", next)
      if (!running.value) position.value.visibility = "hidden"
    })
    emit("change", step.value, index.value)
  },
  { flush: "post" }
)
onMounted(() => {
  if (open.value) void start()
})
onBeforeUnmount(restore)
defineExpose({ setDisabled, start, close, skip, next, back, reset, state, index })
</script>
<template>
  <teleport :to="modal ?? portalTarget ?? 'body'">
    <div
      v-if="target && step"
      ref="portal"
      :popover="modal ? 'manual' : undefined"
      :class="
        modal
          ? 'fixed inset-0 m-0 h-full w-full border-0 bg-transparent p-0 pointer-events-none'
          : 'contents'
      "
    >
      <div
        aria-hidden="true"
        data-tour-spotlight
        class="fixed pointer-events-none tour-spot"
        :style="{
          ...layer,
          ...outline,
          zIndex: 'max(var(--ui-z-modal),var(--ui-z-layer,0))',
          '--tour-time': props.animated ? props.duration + 'ms' : '0ms'
        }"
      />
      <svg
        aria-hidden="true"
        data-tour-overlay
        class="fixed inset-0 h-full w-full pointer-events-none"
        :class="props.ui?.overlay"
        :style="{
          ...layer,
          zIndex: 'max(var(--ui-z-modal),var(--ui-z-layer,0))',
          pointerEvents: interactive ? 'none' : 'auto'
        }"
        @click="props.closeOnOverlay && close()"
      >
        <path
          :d="path"
          fill-rule="evenodd"
          class="pointer-events-auto fill-transparent"
        />
      </svg>
      <section
        ref="panel"
        data-ui-modal
        data-ui-panel="dialog"
        data-tour-panel
        role="dialog"
        :aria-modal="!interactive"
        :aria-labelledby="titleId"
        tabindex="-1"
        class="tour-panel ui-panel pointer-events-auto fixed max-h-[calc(100dvh-1.25rem)] max-w-[calc(100vw-1.25rem)] overflow-auto rounded-(--ui-dialog-radius) bg-(--ui-dialog-bg) text-fg border border-(--ui-card-border) p-(--ui-card-padding) shadow-(--ui-dialog-shadow) outline-none"
        :class="props.ui?.panel"
        :style="{
          ...layer,
          ...position,
          width: props.width,
          '--tour-time': props.animated ? props.duration + 'ms' : '0ms',
          zIndex: 'max(var(--ui-z-modal),var(--ui-z-layer,0))'
        }"
      >
        <header class="flex items-center gap-2">
          <div class="flex flex-1 items-center gap-3">
            <template v-if="props.showProgress">
              <div
                class="flex gap-1"
                aria-hidden="true"
              >
                <span
                  v-for="i in Math.min(props.steps.length, 10)"
                  :key="i"
                  class="rounded-full h-1.5 transition-all motion-reduce:transition-none"
                  :class="
                    i ===
                    Math.ceil(((index + 1) * Math.min(10, props.steps.length)) / props.steps.length)
                      ? 'w-5 bg-primary'
                      : 'w-1.5 bg-border-200'
                  "
                />
              </div>
              <span class="text-xs tabular-nums text-fg-500">
                {{ index + 1 }} / {{ props.steps.length }}
              </span>
            </template>
          </div>
          <tact-button
            icon-only
            variant="ghost"
            color="neutral"
            size="xs"
            :aria-label="labels.close"
            @click="close"
          >
            <x :size="16" />
          </tact-button>
        </header>
        <div
          :key="step.id"
          class="tour-copy mt-2"
        >
          <h2
            :id="titleId"
            class="text-base font-semibold"
            :class="props.ui?.title"
          >
            {{ step.title }}
          </h2>
          <slot
            :step="step"
            :index="index"
            :next="next"
          >
            <p
              class="text-sm text-fg-700 mt-2"
              :class="props.ui?.description"
            >
              {{ step.description }}
            </p>
          </slot>
        </div>
        <footer
          class="mt-5 flex justify-end flex-wrap items-center gap-2"
          :class="props.ui?.actions"
        >
          <button
            v-if="props.showDisable"
            type="button"
            class="me-auto text-xs text-fg-500 hover:text-fg rounded-(--ui-radius-xs) focus-visible:ring-2 focus-visible:ring-primary"
            @click="setDisabled(true)"
          >
            {{ labels.disable }}
          </button>
          <slot
            name="actions"
            v-bind="{ next, back, skip, close, index, last, setDisabled }"
          >
            <tact-button
              v-if="props.showSkip && !last"
              variant="ghost"
              size="xs"
              color="neutral"
              @click="skip"
            >
              {{ labels.skip }}
            </tact-button>
            <tact-button
              v-if="index > 0"
              variant="outline"
              size="xs"
              color="neutral"
              @click="back"
            >
              {{ labels.back }}
            </tact-button>
            <tact-button
              size="xs"
              @click="next"
            >
              {{ last ? labels.done : labels.next }}
            </tact-button>
          </slot>
        </footer>
      </section>
    </div>
  </teleport>
</template>

<style scoped>
.tour-spot {
  box-shadow:
    0 0 0 2px var(--ui-primary),
    0 0 0 150vmax color-mix(in srgb, var(--ui-fg) 48%, transparent);
  transition-property: top, left, width, height, border-radius;
}
.tour-panel {
  transition-property: top, left;
}
.tour-panel,
.tour-spot {
  transition-duration: var(--tour-time);
  transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
  animation: tour-in var(--tour-time) ease-out;
}
.tour-copy {
  animation: tour-copy var(--tour-time) ease-out;
}
@keyframes tour-in {
  from {
    opacity: 0;
  }
}
@keyframes tour-copy {
  from {
    opacity: 0;
    transform: translateY(0.375rem);
  }
}
@media (prefers-reduced-motion: reduce) {
  .tour-spot,
  .tour-panel,
  .tour-copy {
    animation: none;
    transition: none;
  }
}
</style>
