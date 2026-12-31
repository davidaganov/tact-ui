<script setup lang="ts">
import { computed, defineComponent, h, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { AlertCircle, Box, Loader2, Pause, Play, RotateCcw, Smartphone } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactIcon from "../components/ui/TactIcon.vue"
import { cn } from "../lib/cn"
import type { UiParts } from "../types"
import { useModelViewerLabels } from "./config"
import { isWebGlAvailable, registerModelViewer } from "./register"
import type {
  ModelCameraPreset,
  ModelErrorPayload,
  ModelProgressPayload,
  ModelSource
} from "./types"

interface ModelViewerHostElement extends HTMLElement {
  cameraOrbit?: string
  cameraTarget?: string
  fieldOfView?: string
  canActivateAR?: boolean
  activateAR?: () => void
  resetTurntableRotation?: () => void
}

const ModelViewerHost = defineComponent({
  name: "ModelViewerHost",
  props: {
    attrs: { type: Object as () => Record<string, unknown>, required: true }
  },
  setup(hostProps) {
    return () => h("model-viewer", hostProps.attrs)
  }
})

const props = withDefaults(
  defineProps<{
    src?: ModelSource
    alt?: string
    poster?: string
    cameraOrbit?: string
    cameraTarget?: string
    fieldOfView?: string
    cameraPresets?: ModelCameraPreset[]
    autoRotate?: boolean
    ar?: boolean
    arModes?: string
    exposure?: number
    environmentImage?: string
    shadowIntensity?: number
    dracoDecoderLocation?: string
    ktx2TranscoderLocation?: string
    height?: string | number
    lazy?: boolean
    showControls?: boolean
    disabled?: boolean
    readonly?: boolean
    loading?: boolean
    ui?: UiParts<"ModelViewer">
  }>(),
  {
    src: null,
    alt: "3D model",
    poster: undefined,
    cameraOrbit: "0deg 75deg 105%",
    cameraTarget: undefined,
    fieldOfView: undefined,
    cameraPresets: () => [],
    autoRotate: false,
    ar: false,
    arModes: "webxr scene-viewer quick-look",
    exposure: 1,
    environmentImage: undefined,
    shadowIntensity: 0.6,
    dracoDecoderLocation: undefined,
    ktx2TranscoderLocation: undefined,
    height: "400px",
    lazy: true,
    showControls: true,
    disabled: false,
    readonly: false,
    loading: false,
    ui: undefined
  }
)

const emit = defineEmits<{
  progress: [payload: ModelProgressPayload]
  load: []
  error: [payload: ModelErrorPayload]
  cameraChange: [orbit: string]
}>()

const labels = useModelViewerLabels()

const rootRef = ref<HTMLElement | null>(null)
const viewerEl = ref<ModelViewerHostElement | null>(null)
const resolvedUrl = ref<string | null>(null)
const isInViewport = ref(!props.lazy)
const hasActivated = ref(!props.lazy)
const elementReady = ref(false)
const modelLoaded = ref(false)
const progress = ref(0)
const reducedMotion = ref(false)
const rotateEnabled = ref(props.autoRotate)
const activePresetId = ref<string | null>(null)
const currentOrbit = ref(props.cameraOrbit)
const canActivateAr = ref(false)
const errorState = ref<ModelErrorPayload | null>(null)
const reloadKey = ref(0)

let ownedObjectUrl: string | null = null
let io: IntersectionObserver | null = null
let reducedQuery: MediaQueryList | null = null
let mountToken = 0

const resolvedHeight = computed(() =>
  typeof props.height === "number" ? `${props.height}px` : props.height
)
const effectiveAutoRotate = computed(
  () =>
    rotateEnabled.value &&
    !reducedMotion.value &&
    isInViewport.value &&
    !props.disabled &&
    !props.readonly
)
const showViewer = computed(
  () =>
    elementReady.value &&
    hasActivated.value &&
    Boolean(resolvedUrl.value) &&
    !errorState.value &&
    !props.loading
)
const progressPercent = computed(() => Math.round(Math.max(0, Math.min(1, progress.value)) * 100))

const revokeOwnedUrl = () => {
  if (ownedObjectUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
    URL.revokeObjectURL(ownedObjectUrl)
  }
  ownedObjectUrl = null
}

const syncSourceUrl = (source: ModelSource) => {
  revokeOwnedUrl()
  errorState.value = null
  modelLoaded.value = false
  progress.value = 0
  if (!source) {
    resolvedUrl.value = null
    return
  }
  if (typeof source === "string") {
    // Preserve relative paths intact for external GLTF resources/textures.
    resolvedUrl.value = source
    return
  }
  if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    ownedObjectUrl = URL.createObjectURL(source)
    resolvedUrl.value = ownedObjectUrl
  }
}

const initEngine = async () => {
  const token = ++mountToken
  if (!resolvedUrl.value) return
  if (!isWebGlAvailable()) {
    const payload: ModelErrorPayload = {
      code: "webgl-unavailable",
      message: labels.value.webglUnavailable,
      recoverable: false
    }
    errorState.value = payload
    emit("error", payload)
    return
  }

  const ok = await registerModelViewer()
  if (token !== mountToken) return
  if (!ok) {
    const payload: ModelErrorPayload = {
      code: "engine-unavailable",
      message: labels.value.loadError,
      recoverable: true
    }
    errorState.value = payload
    emit("error", payload)
    return
  }

  if (typeof window !== "undefined") {
    const mvCtor = (
      window as unknown as {
        ModelViewerElement?: {
          dracoDecoderLocation?: string
          ktx2TranscoderLocation?: string
        }
      }
    ).ModelViewerElement
    if (mvCtor) {
      if (props.dracoDecoderLocation) mvCtor.dracoDecoderLocation = props.dracoDecoderLocation
      if (props.ktx2TranscoderLocation) {
        mvCtor.ktx2TranscoderLocation = props.ktx2TranscoderLocation
      }
    }
  }
  elementReady.value = true
}

const applyPreset = (preset: ModelCameraPreset) => {
  activePresetId.value = preset.id
  currentOrbit.value = preset.orbit
  if (viewerEl.value) {
    viewerEl.value.cameraOrbit = preset.orbit
    if (preset.target) viewerEl.value.cameraTarget = preset.target
    if (preset.fieldOfView) viewerEl.value.fieldOfView = preset.fieldOfView
  }
  emit("cameraChange", preset.orbit)
}

const resetCamera = () => {
  activePresetId.value = null
  currentOrbit.value = props.cameraOrbit
  if (viewerEl.value) {
    viewerEl.value.cameraOrbit = props.cameraOrbit
    if (props.cameraTarget) viewerEl.value.cameraTarget = props.cameraTarget
    if (props.fieldOfView) viewerEl.value.fieldOfView = props.fieldOfView
    viewerEl.value.resetTurntableRotation?.()
  }
  emit("cameraChange", props.cameraOrbit)
}

const activateAr = () => {
  if (!props.ar || !canActivateAr.value || props.disabled) return
  viewerEl.value?.activateAR?.()
}

const retry = () => {
  errorState.value = null
  modelLoaded.value = false
  progress.value = 0
  reloadKey.value += 1
  hasActivated.value = true
  void initEngine()
}

const handleLoad = () => {
  modelLoaded.value = true
  progress.value = 1
  errorState.value = null
  canActivateAr.value = Boolean(props.ar && viewerEl.value?.canActivateAR)
  emit("load")
}

const handleProgress = (event: Event) => {
  const detail = (event as CustomEvent<{ totalProgress?: number }>).detail
  const totalProgress = Number(detail?.totalProgress ?? 0)
  progress.value = totalProgress
  emit("progress", { totalProgress })
}

const handleError = (event: Event) => {
  const detail = (event as CustomEvent<{ type?: string; sourceError?: unknown }>).detail
  const msg = String(detail?.sourceError ?? "").toLowerCase()
  const isCors = msg.includes("cors") || msg.includes("cross-origin")
  const payload: ModelErrorPayload = {
    code: isCors ? "cors" : "load-failed",
    message: labels.value.loadError,
    recoverable: true
  }
  errorState.value = payload
  modelLoaded.value = false
  emit("error", payload)
}

const viewerAttrs = computed<Record<string, unknown>>(() => ({
  ref: (el: unknown) => {
    viewerEl.value = (el as ModelViewerHostElement | null) ?? null
  },
  key: reloadKey.value,
  src: resolvedUrl.value ?? undefined,
  alt: props.alt,
  poster: props.poster,
  "camera-controls": !props.disabled && !props.readonly ? "" : undefined,
  "camera-orbit": currentOrbit.value,
  "camera-target": props.cameraTarget,
  "field-of-view": props.fieldOfView,
  "auto-rotate": effectiveAutoRotate.value ? "" : undefined,
  ar: props.ar ? "" : undefined,
  "ar-modes": props.ar ? props.arModes : undefined,
  exposure: String(props.exposure),
  "environment-image": props.environmentImage,
  "shadow-intensity": String(props.shadowIntensity),
  "touch-action": "pan-y",
  class: "block h-full w-full outline-none",
  onLoad: handleLoad,
  onProgress: handleProgress,
  onError: handleError
}))

watch(
  () => props.src,
  (next) => {
    syncSourceUrl(next)
    if (hasActivated.value && resolvedUrl.value) void initEngine()
  },
  { immediate: true }
)

watch(
  () => props.autoRotate,
  (val) => {
    rotateEnabled.value = val
  }
)

watch(
  () => props.cameraOrbit,
  (orbit) => {
    currentOrbit.value = orbit
  }
)

defineExpose({
  applyPreset,
  resetCamera,
  activateAr,
  retry
})

const handleReducedChange = (e: MediaQueryListEvent) => {
  reducedMotion.value = e.matches
}

onMounted(() => {
  if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
    reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    reducedMotion.value = reducedQuery.matches
    reducedQuery.addEventListener?.("change", handleReducedChange)
  }

  if (rootRef.value && typeof IntersectionObserver !== "undefined") {
    io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        isInViewport.value = entry.isIntersecting
        if (entry.isIntersecting && !hasActivated.value) {
          hasActivated.value = true
          if (resolvedUrl.value) void initEngine()
        }
      },
      { rootMargin: "120px" }
    )
    io.observe(rootRef.value)
  } else {
    hasActivated.value = true
    isInViewport.value = true
  }

  if (hasActivated.value && resolvedUrl.value) {
    void initEngine()
  }
})

onBeforeUnmount(() => {
  mountToken += 1
  io?.disconnect()
  io = null
  reducedQuery?.removeEventListener?.("change", handleReducedChange)
  reducedQuery = null
  revokeOwnedUrl()
})
</script>

<template>
  <div
    ref="rootRef"
    role="region"
    data-ui-model-viewer
    :aria-label="props.alt || labels.viewer"
    :data-disabled="props.disabled || undefined"
    :data-readonly="props.readonly || undefined"
    :style="{ height: resolvedHeight }"
    :class="
      cn(
        'ui-panel flex w-full min-w-0 flex-col overflow-hidden rounded-(--ui-card-radius) text-fg',
        props.disabled && 'opacity-60',
        props.ui?.root
      )
    "
  >
    <div
      :class="
        cn(
          'relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-surface-100',
          props.ui?.stage
        )
      "
    >
      <div
        v-if="props.loading"
        class="flex h-full w-full items-center justify-center"
        aria-busy="true"
      >
        <tact-icon
          class="animate-spin text-primary"
          :icon="Loader2"
          :size="24"
        />
      </div>

      <div
        v-else-if="!resolvedUrl"
        class="flex flex-col items-center gap-2 p-6 text-center text-fg-500"
      >
        <tact-icon
          :icon="Box"
          :size="24"
        />
        <span class="text-sm">{{ labels.empty }}</span>
      </div>

      <div
        v-else-if="errorState"
        role="alert"
        class="relative flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center"
      >
        <img
          v-if="props.poster"
          :src="props.poster"
          :alt="props.alt"
          class="pointer-events-none absolute inset-0 h-full w-full object-contain opacity-25"
        />
        <tact-icon
          class="relative z-10 text-danger-ink"
          :icon="AlertCircle"
          :size="24"
        />
        <p class="relative z-10 max-w-sm text-sm text-fg-700">
          {{ errorState.message }}
        </p>
        <tact-button
          v-if="errorState.recoverable"
          class="relative z-10"
          size="xs"
          variant="outline"
          :prepend-icon="RotateCcw"
          @click="retry"
        >
          {{ labels.retry }}
        </tact-button>
      </div>

      <template v-else>
        <model-viewer-host
          v-if="showViewer"
          :attrs="viewerAttrs"
        />

        <img
          v-else-if="props.poster"
          :src="props.poster"
          :alt="props.alt"
          class="h-full w-full object-contain"
        />

        <div
          v-else
          class="flex h-full w-full items-center justify-center"
          aria-busy="true"
        >
          <tact-icon
            class="animate-spin text-primary"
            :icon="Loader2"
            :size="24"
          />
        </div>

        <div
          v-if="!modelLoaded && showViewer"
          :class="
            cn(
              'pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-center',
              props.ui?.overlay
            )
          "
        >
          <div
            data-ui-floating
            class="flex items-center gap-2 rounded-(--ui-radius-control) border border-border-200 bg-surface/90 px-3 py-1.5 text-xs text-fg-700 shadow-1"
          >
            <tact-icon
              class="animate-spin text-primary"
              :icon="Loader2"
              :size="14"
            />
            <span>{{ labels.loading }} {{ progressPercent > 0 ? `${progressPercent}%` : "" }}</span>
          </div>
        </div>
      </template>
    </div>

    <div
      v-if="props.showControls && resolvedUrl && !errorState"
      :class="
        cn(
          'flex flex-wrap items-center justify-between gap-2 border-t border-border-200 bg-surface px-3 py-2',
          props.ui?.controls
        )
      "
    >
      <div
        v-if="props.cameraPresets.length > 0"
        role="group"
        :aria-label="labels.presets"
        class="flex flex-wrap items-center gap-1"
      >
        <tact-button
          v-for="preset in props.cameraPresets"
          :key="preset.id"
          size="xs"
          :variant="activePresetId === preset.id ? 'soft' : 'ghost'"
          :disabled="props.disabled || props.readonly"
          @click="() => applyPreset(preset)"
        >
          {{ preset.label }}
        </tact-button>
      </div>

      <div class="ml-auto flex items-center gap-1">
        <tact-button
          size="xs"
          :variant="effectiveAutoRotate ? 'soft' : 'ghost'"
          icon
          :disabled="props.disabled || props.readonly || reducedMotion"
          :aria-label="effectiveAutoRotate ? labels.autoRotateOff : labels.autoRotateOn"
          :title="effectiveAutoRotate ? labels.autoRotateOff : labels.autoRotateOn"
          @click="rotateEnabled = !rotateEnabled"
        >
          <tact-icon
            :icon="effectiveAutoRotate ? Pause : Play"
            :size="14"
          />
        </tact-button>

        <tact-button
          size="xs"
          variant="ghost"
          icon
          :disabled="props.disabled || props.readonly"
          :aria-label="labels.resetView"
          :title="labels.resetView"
          @click="resetCamera"
        >
          <tact-icon
            :icon="RotateCcw"
            :size="14"
          />
        </tact-button>

        <tact-button
          v-if="props.ar && canActivateAr"
          size="xs"
          variant="outline"
          :prepend-icon="Smartphone"
          :disabled="props.disabled"
          @click="activateAr"
        >
          {{ labels.viewInAr }}
        </tact-button>
      </div>
    </div>
  </div>
</template>
