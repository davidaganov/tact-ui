<script setup lang="ts">
import type { PDFDocumentLoadingTask, PDFDocumentProxy, TextLayer } from "pdfjs-dist"
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue"
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  FileText,
  LayoutPanelLeft,
  Loader2,
  Lock,
  Maximize2,
  MoreHorizontal,
  Printer,
  RotateCcw,
  RotateCw,
  Scan,
  Search,
  X,
  ZoomIn,
  ZoomOut
} from "@lucide/vue"
import TactDrawer from "../components/base/drawer/TactDrawer.vue"
import TactButton from "../components/ui/TactButton.vue"
import TactIcon from "../components/ui/TactIcon.vue"
import TactPopover from "../components/ui/TactPopover.vue"
import TactScrollBlock from "../components/ui/TactScrollBlock.vue"
import { cn } from "../lib/cn"
import type { UiParts } from "../types"
import { usePdfLabels } from "./config"
import PdfPageCanvas from "./PdfPageCanvas.vue"
import PdfThumbnails from "./PdfThumbnails.vue"
import type {
  PdfErrorCode,
  PdfErrorPayload,
  PdfLoadedPayload,
  PdfPasswordPayload,
  PdfRotation,
  PdfSearchMatch,
  PdfSearchResultsPayload,
  PdfSource,
  PdfZoomMode
} from "./types"
import {
  clampScale,
  computePageScale,
  computeVisiblePageWindow,
  normalizeRotation,
  prunePageCache,
  resolvePdfErrorCode,
  searchPagesText
} from "./utils"

const props = withDefaults(
  defineProps<{
    src?: PdfSource
    workerUrl?: string
    cMapUrl?: string
    standardFontDataUrl?: string
    wasmUrl?: string
    title?: string
    fileName?: string
    height?: string | number
    maxCanvasPixels?: number
    maxCachedPages?: number
    allowDownload?: boolean
    allowPrint?: boolean
    allowSearch?: boolean
    allowThumbnails?: boolean
    showToolbar?: boolean
    disabled?: boolean
    readonly?: boolean
    loading?: boolean
    ui?: UiParts<"PdfViewer">
  }>(),
  {
    src: null,
    workerUrl: undefined,
    cMapUrl: undefined,
    standardFontDataUrl: undefined,
    wasmUrl: undefined,
    title: undefined,
    fileName: "document.pdf",
    height: "640px",
    maxCanvasPixels: 4_194_304,
    maxCachedPages: 12,
    allowDownload: true,
    allowPrint: false,
    allowSearch: true,
    allowThumbnails: true,
    showToolbar: true,
    disabled: false,
    readonly: false,
    loading: false,
    ui: undefined
  }
)

const page = defineModel<number>("page", { default: 1 })
const zoomMode = defineModel<PdfZoomMode>("zoomMode", { default: "fit-width" })
const scale = defineModel<number>("scale", { default: 1 })
const rotation = defineModel<PdfRotation>("rotation", { default: 0 })

const emit = defineEmits<{
  loaded: [payload: PdfLoadedPayload]
  passwordRequired: [payload: PdfPasswordPayload]
  error: [payload: PdfErrorPayload]
  searchResults: [payload: PdfSearchResultsPayload]
  download: []
  print: []
}>()

const labels = usePdfLabels()

const scrollBlockRef = ref<InstanceType<typeof TactScrollBlock> | null>(null)
const getViewportEl = () => scrollBlockRef.value?.contentElement() ?? null
const pdfDoc = shallowRef<PDFDocumentProxy | null>(null)
const textLayerCtor = shallowRef<typeof TextLayer | null>(null)
const numPages = ref(0)
const basePageWidth = ref(612)
const basePageHeight = ref(792)
const containerWidth = ref(720)
const containerHeight = ref(600)
const isLoadingDoc = ref(false)
const errorState = ref<PdfErrorPayload | null>(null)
const passwordPrompt = ref<{ reason: "need-password" | "incorrect-password" } | null>(null)
const passwordInput = ref("")
const thumbnailsOpen = ref(false)
const mobileDrawerOpen = ref(false)
const searchOpen = ref(false)
const moreMenuOpen = ref(false)
const searchQuery = ref("")
const searchMatches = ref<PdfSearchMatch[]>([])
const activeMatchIndex = ref(-1)
const pageInputValue = ref(String(page.value))
const isMounted = ref(false)

let activeLoadingTask: PDFDocumentLoadingTask | null = null
let pendingPasswordCallback: ((password: string) => void) | null = null
let loadToken = 0
let resizeObserver: ResizeObserver | null = null
const textCache = new Map<number, string>()

const resolvedHeight = computed(() =>
  typeof props.height === "number" ? `${props.height}px` : props.height
)
const effectiveScale = computed(() =>
  computePageScale({
    mode: zoomMode.value,
    scale: scale.value,
    pageWidth: rotation.value % 180 === 0 ? basePageWidth.value : basePageHeight.value,
    pageHeight: rotation.value % 180 === 0 ? basePageHeight.value : basePageWidth.value,
    containerWidth: containerWidth.value,
    containerHeight: containerHeight.value
  })
)
const zoomPercentLabel = computed(() => `${Math.round(effectiveScale.value * 100)}%`)
const visiblePages = computed(() => computeVisiblePageWindow(page.value, numPages.value, 1))
const isBusy = computed(() => props.loading || isLoadingDoc.value)
const canControl = computed(
  () => !props.disabled && !isBusy.value && Boolean(pdfDoc.value) && !errorState.value
)

const errorMessageFor = (code: PdfErrorCode) => {
  switch (code) {
    case "missing-worker":
      return labels.value.missingWorker
    case "cors":
      return labels.value.corsError
    case "invalid-pdf":
      return labels.value.invalidPdf
    case "empty":
      return labels.value.emptyPdf
    default:
      return labels.value.loadError
  }
}

const destroyDocument = async () => {
  pendingPasswordCallback = null
  passwordPrompt.value = null
  textCache.clear()
  searchMatches.value = []
  activeMatchIndex.value = -1

  if (activeLoadingTask) {
    const task = activeLoadingTask
    activeLoadingTask = null
    try {
      await task.destroy()
    } catch {
      // Ignore cleanup errors on aborted loading task.
    }
  }
  if (pdfDoc.value) {
    const doc = pdfDoc.value
    pdfDoc.value = null
    try {
      await doc.cleanup()
    } catch {
      // Ignore cleanup errors.
    }
  }
  numPages.value = 0
}

const loadDocument = async () => {
  const token = ++loadToken
  await destroyDocument()
  errorState.value = null

  if (!isMounted.value || !props.src) return

  if (
    (props.src instanceof Uint8Array && props.src.byteLength === 0) ||
    (props.src instanceof ArrayBuffer && props.src.byteLength === 0) ||
    (props.src instanceof Blob && props.src.size === 0)
  ) {
    const payload: PdfErrorPayload = {
      code: "empty",
      message: labels.value.emptyPdf,
      recoverable: false
    }
    errorState.value = payload
    emit("error", payload)
    return
  }

  isLoadingDoc.value = true
  try {
    const pdfjs = await import("pdfjs-dist")
    if (token !== loadToken) return

    textLayerCtor.value = pdfjs.TextLayer
    if (props.workerUrl) {
      pdfjs.GlobalWorkerOptions.workerSrc = props.workerUrl
    } else if (!pdfjs.GlobalWorkerOptions.workerSrc) {
      const payload: PdfErrorPayload = {
        code: "missing-worker",
        message: labels.value.missingWorker,
        recoverable: true
      }
      errorState.value = payload
      emit("error", payload)
      return
    }

    let sourceParam: { url?: string; data?: Uint8Array }
    if (typeof props.src === "string") {
      sourceParam = { url: props.src }
    } else if (props.src instanceof Blob) {
      const buf = await props.src.arrayBuffer()
      if (token !== loadToken) return
      sourceParam = { data: new Uint8Array(buf) }
    } else if (props.src instanceof ArrayBuffer) {
      sourceParam = { data: new Uint8Array(props.src.slice(0)) }
    } else {
      sourceParam = { data: props.src.slice(0) }
    }

    const docOptions: Record<string, unknown> = {
      ...sourceParam,
      isEvalSupported: false,
      useSystemFonts: false
    }
    if (props.cMapUrl) {
      docOptions.cMapUrl = props.cMapUrl
      docOptions.cMapPacked = true
    }
    if (props.standardFontDataUrl) {
      docOptions.standardFontDataUrl = props.standardFontDataUrl
    }
    if (props.wasmUrl) {
      docOptions.wasmUrl = props.wasmUrl
    }

    const task = pdfjs.getDocument(docOptions)
    activeLoadingTask = task

    task.onPassword = (updatePassword: (password: string) => void, reason: number) => {
      if (token !== loadToken) return
      const kind =
        reason === pdfjs.PasswordResponses.INCORRECT_PASSWORD
          ? "incorrect-password"
          : "need-password"
      pendingPasswordCallback = updatePassword
      passwordPrompt.value = { reason: kind }
      isLoadingDoc.value = false
      emit("passwordRequired", {
        reason: kind,
        submit: (pw: string) => {
          passwordPrompt.value = null
          isLoadingDoc.value = true
          updatePassword(pw)
        }
      })
    }

    const doc = await task.promise
    if (token !== loadToken) {
      await task.destroy().catch(() => {})
      return
    }
    passwordPrompt.value = null
    pdfDoc.value = doc
    numPages.value = doc.numPages

    if (doc.numPages === 0) {
      const payload: PdfErrorPayload = {
        code: "empty",
        message: labels.value.emptyPdf,
        recoverable: false
      }
      errorState.value = payload
      emit("error", payload)
      return
    }

    const clampedPage = Math.max(1, Math.min(doc.numPages, page.value))
    page.value = clampedPage
    pageInputValue.value = String(clampedPage)

    const firstPage = await doc.getPage(clampedPage)
    if (token !== loadToken) return
    const vp = firstPage.getViewport({ scale: 1 })
    basePageWidth.value = vp.width
    basePageHeight.value = vp.height

    let docTitle: string | null = null
    try {
      const meta = await doc.getMetadata()
      const info = meta.info as Record<string, unknown> | undefined
      if (typeof info?.Title === "string" && info.Title.trim()) docTitle = info.Title.trim()
    } catch {
      docTitle = null
    }

    emit("loaded", {
      numPages: doc.numPages,
      title: docTitle,
      fingerprint: doc.fingerprints[0] ?? ""
    })
  } catch (err) {
    if (token !== loadToken) return
    const code = resolvePdfErrorCode(err, Boolean(props.workerUrl))
    const payload: PdfErrorPayload = {
      code,
      message: errorMessageFor(code),
      recoverable: code !== "invalid-pdf" && code !== "empty"
    }
    errorState.value = payload
    emit("error", payload)
  } finally {
    if (token === loadToken) isLoadingDoc.value = false
  }
}

const goToPage = (target: number) => {
  if (!numPages.value) return
  const clamped = Math.max(1, Math.min(numPages.value, Math.floor(target)))
  page.value = clamped
  pageInputValue.value = String(clamped)
  mobileDrawerOpen.value = false
}

const prevPage = () => goToPage(page.value - 1)
const nextPage = () => goToPage(page.value + 1)

const zoomIn = () => {
  zoomMode.value = "percent"
  scale.value = clampScale(effectiveScale.value + 0.25)
}

const zoomOut = () => {
  zoomMode.value = "percent"
  scale.value = clampScale(effectiveScale.value - 0.25)
}

const setZoomMode = (mode: PdfZoomMode) => {
  zoomMode.value = mode
  if (mode === "percent") scale.value = clampScale(effectiveScale.value)
  moreMenuOpen.value = false
}

const rotate = (delta: number) => {
  rotation.value = normalizeRotation(rotation.value + delta)
  moreMenuOpen.value = false
}

const search = async (query: string) => {
  searchQuery.value = query
  const doc = pdfDoc.value
  if (!doc || !query.trim()) {
    searchMatches.value = []
    activeMatchIndex.value = -1
    emit("searchResults", { query, total: 0, currentIndex: -1, matches: [] })
    return
  }

  const keep = new Set(visiblePages.value)
  for (let p = 1; p <= doc.numPages; p++) {
    if (!textCache.has(p)) {
      const pdfPage = await doc.getPage(p)
      const content = await pdfPage.getTextContent()
      const text = content.items.map((item) => ("str" in item ? item.str : "")).join(" ")
      textCache.set(p, text)
      prunePageCache(textCache, keep, Math.max(props.maxCachedPages, doc.numPages))
    }
  }

  const matches = searchPagesText(textCache, query)
  searchMatches.value = matches
  activeMatchIndex.value = matches.length > 0 ? 0 : -1
  if (matches[0]) goToPage(matches[0].page)
  emit("searchResults", {
    query,
    total: matches.length,
    currentIndex: activeMatchIndex.value,
    matches
  })
}

const nextMatch = () => {
  if (!searchMatches.value.length) return
  activeMatchIndex.value = (activeMatchIndex.value + 1) % searchMatches.value.length
  const match = searchMatches.value[activeMatchIndex.value]
  if (match) goToPage(match.page)
}

const prevMatch = () => {
  if (!searchMatches.value.length) return
  activeMatchIndex.value =
    (activeMatchIndex.value - 1 + searchMatches.value.length) % searchMatches.value.length
  const match = searchMatches.value[activeMatchIndex.value]
  if (match) goToPage(match.page)
}

const download = () => {
  if (!props.allowDownload || !props.src || typeof document === "undefined") return
  emit("download")
  let href = ""
  let revoke = false
  if (typeof props.src === "string") {
    href = props.src
  } else {
    const blob =
      props.src instanceof Blob
        ? props.src
        : new Blob([props.src instanceof Uint8Array ? props.src.slice() : props.src], {
            type: "application/pdf"
          })
    href = URL.createObjectURL(blob)
    revoke = true
  }
  const link = document.createElement("a")
  link.href = href
  link.download = props.fileName
  link.rel = "noopener"
  link.click()
  if (revoke) setTimeout(() => URL.revokeObjectURL(href), 1000)
  moreMenuOpen.value = false
}

const print = () => {
  if (!props.allowPrint || typeof window === "undefined") return
  emit("print")
  window.print()
  moreMenuOpen.value = false
}

const retry = () => {
  void loadDocument()
}

const handlePageSubmit = () => {
  const parsed = Number(pageInputValue.value)
  if (Number.isFinite(parsed) && parsed >= 1) goToPage(parsed)
  else pageInputValue.value = String(page.value)
}

const handlePasswordSubmit = () => {
  if (!pendingPasswordCallback || !passwordInput.value) return
  const cb = pendingPasswordCallback
  const value = passwordInput.value
  passwordInput.value = ""
  passwordPrompt.value = null
  isLoadingDoc.value = true
  cb(value)
}

const handleSearchInput = () => {
  void search(searchQuery.value)
}

const toggleThumbnails = () => {
  if (typeof window !== "undefined" && window.innerWidth < 768) {
    mobileDrawerOpen.value = !mobileDrawerOpen.value
  } else {
    thumbnailsOpen.value = !thumbnailsOpen.value
  }
}

watch(
  () => [props.src, props.workerUrl, props.cMapUrl, props.standardFontDataUrl, props.wasmUrl],
  () => {
    void loadDocument()
  }
)

watch(page, (next) => {
  pageInputValue.value = String(next)
})

defineExpose({
  goToPage,
  nextPage,
  prevPage,
  zoomIn,
  zoomOut,
  setZoomMode,
  rotate,
  search,
  nextMatch,
  prevMatch,
  download,
  print,
  retry
})

onMounted(() => {
  isMounted.value = true
  const el = getViewportEl()
  if (el && typeof ResizeObserver !== "undefined") {
    const updateBox = () => {
      const current = getViewportEl()
      if (!current) return
      containerWidth.value = current.clientWidth || 720
      containerHeight.value = current.clientHeight || 600
    }
    updateBox()
    resizeObserver = new ResizeObserver(updateBox)
    resizeObserver.observe(el)
  }
  if (props.src) void loadDocument()
})

onBeforeUnmount(() => {
  loadToken += 1
  resizeObserver?.disconnect()
  resizeObserver = null
  void destroyDocument()
})
</script>

<template>
  <div
    role="region"
    data-ui-pdf
    :aria-label="props.title ?? labels.viewer"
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
      v-if="props.showToolbar"
      :class="
        cn(
          'flex flex-wrap items-center justify-between gap-2 border-b border-border-200 bg-surface px-3 py-2',
          props.ui?.toolbar
        )
      "
    >
      <div class="flex items-center gap-1">
        <tact-button
          v-if="props.allowThumbnails"
          size="xs"
          :variant="thumbnailsOpen || mobileDrawerOpen ? 'soft' : 'ghost'"
          icon
          :disabled="!canControl"
          :aria-label="labels.thumbnails"
          :title="labels.thumbnails"
          @click="toggleThumbnails"
        >
          <tact-icon
            :icon="LayoutPanelLeft"
            :size="15"
            :class="(thumbnailsOpen || mobileDrawerOpen) && '[&_rect:first-of-type]:fill-current'"
          />
        </tact-button>

        <tact-button
          size="xs"
          variant="ghost"
          icon
          :disabled="!canControl || page <= 1"
          :aria-label="labels.previousPage"
          :title="labels.previousPage"
          @click="prevPage"
        >
          <tact-icon
            :icon="ChevronLeft"
            :size="15"
          />
        </tact-button>

        <form
          class="flex items-center gap-1"
          @submit.prevent="handlePageSubmit"
        >
          <input
            v-model="pageInputValue"
            type="text"
            inputmode="numeric"
            class="ios-field-text h-(--ui-control-h-xs) w-11 rounded-(--ui-input-radius) border border-(--ui-input-border) bg-(--ui-input-bg) px-1.5 text-center font-mono text-xs tabular-nums text-fg outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
            :disabled="!canControl"
            :aria-label="labels.pageInput"
            @blur="handlePageSubmit"
          />
          <span class="font-mono text-xs tabular-nums text-fg-500">
            {{ labels.ofPages }} {{ numPages }}
          </span>
        </form>

        <tact-button
          size="xs"
          variant="ghost"
          icon
          :disabled="!canControl || page >= numPages"
          :aria-label="labels.nextPage"
          :title="labels.nextPage"
          @click="nextPage"
        >
          <tact-icon
            :icon="ChevronRight"
            :size="15"
          />
        </tact-button>
      </div>

      <div class="flex items-center gap-1">
        <tact-button
          size="xs"
          variant="ghost"
          icon
          :disabled="!canControl"
          :aria-label="labels.zoomOut"
          :title="labels.zoomOut"
          @click="zoomOut"
        >
          <tact-icon
            :icon="ZoomOut"
            :size="15"
          />
        </tact-button>

        <span class="min-w-12 text-center font-mono text-xs tabular-nums text-fg-500">
          {{ zoomPercentLabel }}
        </span>

        <tact-button
          size="xs"
          variant="ghost"
          icon
          :disabled="!canControl"
          :aria-label="labels.zoomIn"
          :title="labels.zoomIn"
          @click="zoomIn"
        >
          <tact-icon
            :icon="ZoomIn"
            :size="15"
          />
        </tact-button>

        <div class="hidden items-center gap-1 sm:flex">
          <tact-button
            size="xs"
            :variant="zoomMode === 'fit-width' ? 'soft' : 'ghost'"
            icon
            :disabled="!canControl"
            :aria-label="labels.fitWidth"
            :title="labels.fitWidth"
            @click="() => setZoomMode('fit-width')"
          >
            <tact-icon
              :icon="Maximize2"
              :size="14"
            />
          </tact-button>

          <tact-button
            size="xs"
            :variant="zoomMode === 'fit-page' ? 'soft' : 'ghost'"
            icon
            :disabled="!canControl"
            :aria-label="labels.fitPage"
            :title="labels.fitPage"
            @click="() => setZoomMode('fit-page')"
          >
            <tact-icon
              :icon="Scan"
              :size="14"
            />
          </tact-button>

          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="!canControl"
            :aria-label="labels.rotateLeft"
            :title="labels.rotateLeft"
            @click="() => rotate(-90)"
          >
            <tact-icon
              :icon="RotateCcw"
              :size="14"
            />
          </tact-button>

          <tact-button
            size="xs"
            variant="ghost"
            icon
            :disabled="!canControl"
            :aria-label="labels.rotateRight"
            :title="labels.rotateRight"
            @click="() => rotate(90)"
          >
            <tact-icon
              :icon="RotateCw"
              :size="14"
            />
          </tact-button>

          <tact-button
            v-if="props.allowSearch"
            size="xs"
            :variant="searchOpen ? 'soft' : 'ghost'"
            icon
            :disabled="!canControl"
            :aria-label="labels.search"
            :title="labels.search"
            @click="searchOpen = !searchOpen"
          >
            <tact-icon
              :icon="Search"
              :size="14"
            />
          </tact-button>

          <tact-button
            v-if="props.allowDownload"
            size="xs"
            variant="ghost"
            icon
            :disabled="!canControl"
            :aria-label="labels.download"
            :title="labels.download"
            @click="download"
          >
            <tact-icon
              :icon="Download"
              :size="14"
            />
          </tact-button>

          <tact-button
            v-if="props.allowPrint"
            size="xs"
            variant="ghost"
            icon
            :disabled="!canControl"
            :aria-label="labels.print"
            :title="labels.print"
            @click="print"
          >
            <tact-icon
              :icon="Printer"
              :size="14"
            />
          </tact-button>
        </div>

        <tact-popover
          v-model:open="moreMenuOpen"
          side="bottom"
          align="end"
          width="w-44"
        >
          <template #trigger>
            <tact-button
              size="xs"
              variant="ghost"
              icon
              class="sm:hidden"
              :disabled="!canControl"
              :aria-label="labels.moreActions"
              :title="labels.moreActions"
            >
              <tact-icon
                :icon="MoreHorizontal"
                :size="15"
              />
            </tact-button>
          </template>

          <div class="flex flex-col gap-0.5 p-1">
            <tact-button
              size="xs"
              variant="ghost"
              class="justify-start"
              :prepend-icon="Maximize2"
              @click="() => setZoomMode('fit-width')"
            >
              {{ labels.fitWidth }}
            </tact-button>
            <tact-button
              size="xs"
              variant="ghost"
              class="justify-start"
              :prepend-icon="Scan"
              @click="() => setZoomMode('fit-page')"
            >
              {{ labels.fitPage }}
            </tact-button>
            <tact-button
              size="xs"
              variant="ghost"
              class="justify-start"
              :prepend-icon="RotateCw"
              @click="() => rotate(90)"
            >
              {{ labels.rotateRight }}
            </tact-button>
            <tact-button
              v-if="props.allowSearch"
              size="xs"
              variant="ghost"
              class="justify-start"
              :prepend-icon="Search"
              @click="
                () => {
                  searchOpen = !searchOpen
                  moreMenuOpen = false
                }
              "
            >
              {{ labels.search }}
            </tact-button>
            <tact-button
              v-if="props.allowDownload"
              size="xs"
              variant="ghost"
              class="justify-start"
              :prepend-icon="Download"
              @click="download"
            >
              {{ labels.download }}
            </tact-button>
            <tact-button
              v-if="props.allowPrint"
              size="xs"
              variant="ghost"
              class="justify-start"
              :prepend-icon="Printer"
              @click="print"
            >
              {{ labels.print }}
            </tact-button>
          </div>
        </tact-popover>
      </div>
    </div>

    <div
      v-if="searchOpen && canControl"
      class="flex flex-wrap items-center gap-2 border-b border-border-200 bg-surface-50 px-3 py-1.5"
    >
      <input
        v-model="searchQuery"
        type="search"
        class="ios-field-text h-(--ui-control-h-xs) min-w-40 flex-1 rounded-(--ui-input-radius) border border-(--ui-input-border) bg-(--ui-input-bg) px-2 text-xs text-fg outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        :placeholder="labels.searchPlaceholder"
        :aria-label="labels.searchPlaceholder"
        @input="handleSearchInput"
        @keydown.enter.prevent="nextMatch"
      />
      <span class="font-mono text-xs tabular-nums text-fg-500">
        {{
          searchMatches.length > 0
            ? `${activeMatchIndex + 1} / ${searchMatches.length}`
            : searchQuery.trim()
              ? labels.noMatches
              : ""
        }}
      </span>
      <tact-button
        size="xs"
        variant="ghost"
        icon
        :disabled="!searchMatches.length"
        :aria-label="labels.previousMatch"
        :title="labels.previousMatch"
        @click="prevMatch"
      >
        <tact-icon
          :icon="ChevronUp"
          :size="14"
        />
      </tact-button>
      <tact-button
        size="xs"
        variant="ghost"
        icon
        :disabled="!searchMatches.length"
        :aria-label="labels.nextMatch"
        :title="labels.nextMatch"
        @click="nextMatch"
      >
        <tact-icon
          :icon="ChevronDown"
          :size="14"
        />
      </tact-button>
      <tact-button
        size="xs"
        variant="ghost"
        icon
        :aria-label="labels.search"
        @click="
          () => {
            searchOpen = false
            search('')
          }
        "
      >
        <tact-icon
          :icon="X"
          :size="14"
        />
      </tact-button>
    </div>

    <div class="relative flex min-h-0 flex-1">
      <aside
        v-if="thumbnailsOpen && pdfDoc && props.allowThumbnails"
        :class="
          cn(
            'hidden w-36 shrink-0 border-r border-border-200 bg-surface-50 md:block',
            props.ui?.sidebar
          )
        "
      >
        <pdf-thumbnails
          :pdf-doc="pdfDoc"
          :num-pages="numPages"
          :current-page="page"
          :rotation="rotation"
          :label="labels.thumbnails"
          @select="goToPage"
        />
      </aside>

      <div
        v-if="isBusy"
        class="absolute inset-0 z-10 flex items-center justify-center bg-surface-100/80 text-fg-500"
        aria-busy="true"
      >
        <tact-icon
          class="animate-spin text-primary"
          :icon="Loader2"
          :size="24"
        />
      </div>

      <tact-scroll-block
        ref="scrollBlockRef"
        orientation="both"
        type="auto"
        class="min-h-0 flex-1 bg-surface-100"
        :viewport-class="
          cn(
            'p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40',
            props.ui?.viewport
          )
        "
      >
        <div
          v-if="!isBusy && passwordPrompt"
          class="mx-auto flex h-full max-w-xs flex-col items-center justify-center gap-3 text-center"
        >
          <tact-icon
            class="text-primary"
            :icon="Lock"
            :size="24"
          />
          <div class="space-y-1">
            <h3 class="text-sm font-semibold text-fg">
              {{ labels.passwordTitle }}
            </h3>
            <p class="text-xs text-fg-500">
              {{
                passwordPrompt.reason === "incorrect-password"
                  ? labels.passwordIncorrect
                  : labels.passwordDescription
              }}
            </p>
          </div>
          <form
            class="flex w-full gap-2"
            @submit.prevent="handlePasswordSubmit"
          >
            <input
              v-model="passwordInput"
              type="password"
              class="ios-field-text h-(--ui-control-h-sm) flex-1 rounded-(--ui-input-radius) border border-(--ui-input-border) bg-(--ui-input-bg) px-2.5 text-sm text-fg outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              :placeholder="labels.passwordPlaceholder"
              :aria-label="labels.passwordPlaceholder"
            />
            <tact-button
              size="sm"
              type="submit"
              variant="solid"
            >
              {{ labels.unlock }}
            </tact-button>
          </form>
        </div>

        <div
          v-else-if="!isBusy && errorState"
          role="alert"
          class="mx-auto flex h-full max-w-sm flex-col items-center justify-center gap-3 text-center"
        >
          <tact-icon
            class="text-danger-ink"
            :icon="AlertCircle"
            :size="24"
          />
          <p class="text-sm text-fg-700">
            {{ errorState.message }}
          </p>
          <tact-button
            v-if="errorState.recoverable"
            size="xs"
            variant="outline"
            :prepend-icon="RotateCcw"
            @click="retry"
          >
            {{ labels.retry }}
          </tact-button>
        </div>

        <div
          v-else-if="!props.src || !pdfDoc"
          class="flex h-full flex-col items-center justify-center gap-2 text-fg-500"
        >
          <tact-icon
            :icon="FileText"
            :size="24"
          />
          <span class="text-sm">{{ labels.empty }}</span>
        </div>

        <div
          v-else
          class="flex flex-col items-center gap-4"
        >
          <pdf-page-canvas
            v-for="pageNum in visiblePages"
            :key="`${pageNum}-${rotation}`"
            :pdf-doc="pdfDoc"
            :text-layer-ctor="textLayerCtor"
            :page-number="pageNum"
            :scale="effectiveScale"
            :rotation="rotation"
            :max-canvas-pixels="props.maxCanvasPixels"
            :search-query="searchOpen ? searchQuery : ''"
            :class="props.ui?.page"
          />
        </div>
      </tact-scroll-block>
    </div>

    <tact-drawer
      v-if="pdfDoc && props.allowThumbnails"
      v-model="mobileDrawerOpen"
      side="left"
      :title="labels.thumbnails"
    >
      <pdf-thumbnails
        :pdf-doc="pdfDoc"
        :num-pages="numPages"
        :current-page="page"
        :rotation="rotation"
        :label="labels.thumbnails"
        @select="goToPage"
      />
    </tact-drawer>
  </div>
</template>
