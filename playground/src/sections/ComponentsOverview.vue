<script setup lang="ts">
import catalog from "virtual:pure-catalog"
import { computed, ref, watch } from "vue"
import { ArrowDownAZ, ArrowUpRight, LayoutGrid, List, SearchX } from "@lucide/vue"
import {
  TactButton,
  TactEmptyState,
  TactIcon,
  TactPagination,
  TactSearchField,
  TactSelect,
  TactStatusBadge,
  type UiTheme
} from "../../../src"
import ComponentPreview from "../components/ComponentPreview.vue"
import PreviewFrame from "../components/PreviewFrame.vue"
import { usePlaygroundI18n } from "../i18n"
import { catalogCategories, translateGroupName } from "../navigation"
import { initialValues, isOverlay, isViewportIsolated, slotText } from "../samples"

const props = defineProps<{ theme: UiTheme; dark: boolean }>()
const emit = defineEmits<{ navigate: [id: string] }>()

const { t, lang } = usePlaygroundI18n()
const readInitialPage = () => {
  if (typeof window === "undefined") return 1
  const queryPart = location.hash.split("?")[1]
  if (!queryPart) return 1
  const parsed = Number.parseInt(new URLSearchParams(queryPart).get("page") ?? "", 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1
}

const syncPageQuery = (nextPage: number) => {
  if (typeof window === "undefined") return
  const [base = "#/components"] = location.hash.split("?", 1)
  if (!base.startsWith("#/components")) return
  const target = nextPage > 1 ? `#/components?page=${nextPage}` : "#/components"
  if (location.hash !== target) {
    history.replaceState(history.state, "", target)
  }
}

const activeCategory = ref("all")
const query = ref("")
const compact = ref(false)
const alphabetical = ref(false)
const page = ref(readInitialPage())
const PAGE_SIZE = 24
const ru = computed(() => lang.value === "ru")

watch([activeCategory, query, alphabetical], () => {
  page.value = 1
  syncPageQuery(1)
})

const handlePageChange = (next: number) => {
  page.value = next
  syncPageQuery(next)
  const viewport = document.querySelector<HTMLElement>(
    "[data-playground-components-scroll] [data-reka-scroll-area-viewport]"
  )
  if (viewport) viewport.scrollTo({ top: 0, behavior: "smooth" })
  else window.scrollTo({ top: 0, behavior: "smooth" })
}

const CANVAS_PREVIEW_WIDTH: Record<string, number> = {
  TactListGroup: 360,
  TactRichEditor: 720,
  TactDataGrid: 760,
  TactKanbanBoard: 820,
  TactMap: 700,
  TactScheduler: 820,
  TactSchemaForm: 500,
  TactFormWizard: 540,
  TactFieldArray: 540,
  TactAutoForm: 500
}

const canvasPreviewWidth = (name: string) => CANVAS_PREVIEW_WIDTH[name]

const vFit = {
  mounted(element: HTMLElement) {
    const observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      const scale = Math.min(
        1,
        136 / entry.contentRect.height,
        element.clientWidth / element.scrollWidth
      )
      element.style.setProperty("--preview-scale", String(scale))
    })
    observer.observe(element)
    previews.set(element, observer)
  },
  unmounted(element: HTMLElement) {
    previews.get(element)?.disconnect()
    previews.delete(element)
  }
}

const vFitCanvas = {
  mounted(element: HTMLElement, binding: { value: number }) {
    const update = () => {
      const targetWidth = binding.value
      const available = element.clientWidth
      if (!available || !targetWidth) return
      element.style.setProperty("--canvas-w", `${targetWidth}px`)
      element.style.setProperty("--canvas-scale", String(Math.min(1, available / targetWidth)))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    previews.set(element, observer)
  },
  unmounted(element: HTMLElement) {
    previews.get(element)?.disconnect()
    previews.delete(element)
  }
}
const previews = new WeakMap<HTMLElement, ResizeObserver>()

const previewValues = new Map(
  catalog.map((entry) => {
    const base = initialValues(entry)
    if (entry.name === "TactStatGroup" && Array.isArray(base.items)) {
      return [entry.name, { ...base, columns: 2, items: base.items.slice(0, 2) }] as const
    }
    return [entry.name, base] as const
  })
)

const translateGroup = (group: string) => translateGroupName(group, ru.value)

const canRenderMiniPreview = (name: string) =>
  !isOverlay(name) &&
  !isViewportIsolated(name) &&
  !["TactCommandPalette", "TactToastContainer"].includes(name)

const categoryOptions = computed(() => [
  { value: "all", label: ru.value ? "Все категории" : "All categories" },
  ...catalogCategories.map((cat) => ({
    value: cat.group,
    label: cat.addon ? `${translateGroup(cat.group)} (${cat.addon})` : translateGroup(cat.group)
  }))
])

const items = computed(() => {
  const q = query.value.trim().toLowerCase()
  return catalogCategories
    .filter((cat) => activeCategory.value === "all" || cat.group === activeCategory.value)
    .flatMap((cat) =>
      cat.names
        .filter((name) => name !== "TactProvider" && previewValues.has(name))
        .map((name) => {
          return {
            name,
            group: cat.group,
            groupLabel: translateGroup(cat.group),
            icon: cat.icon,
            description: (t.value.componentDescriptions as Record<string, string>)[name] ?? ""
          }
        })
    )
    .filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.groupLabel.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    )
})
const sortedItems = computed(() =>
  alphabetical.value ? [...items.value].sort((a, b) => a.name.localeCompare(b.name)) : items.value
)

type OverviewSection = {
  label: string
  addon: string | undefined
  entries: typeof items.value
}

const pages = computed<Array<{ sections: OverviewSection[]; start: number; end: number }>>(() => {
  if (!sortedItems.value.length) return []

  if (alphabetical.value) {
    const result: Array<{ sections: OverviewSection[]; start: number; end: number }> = []
    for (let i = 0; i < sortedItems.value.length; i += PAGE_SIZE) {
      const slice = sortedItems.value.slice(i, i + PAGE_SIZE)
      result.push({
        sections: [{ label: "", addon: undefined, entries: slice }],
        start: i + 1,
        end: i + slice.length
      })
    }
    return result
  }

  const allSections: OverviewSection[] = catalogCategories
    .map(({ group, addon }) => ({
      label: translateGroup(group),
      addon,
      entries: items.value.filter((item) => item.group === group)
    }))
    .filter((section) => section.entries.length)

  const result: Array<{ sections: OverviewSection[]; start: number; end: number }> = []
  let current: OverviewSection[] = []
  let currentCount = 0
  let offset = 0

  for (const section of allSections) {
    const count = section.entries.length
    if (current.length > 0 && currentCount + count > PAGE_SIZE) {
      result.push({ sections: current, start: offset + 1, end: offset + currentCount })
      offset += currentCount
      current = []
      currentCount = 0
    }
    current.push(section)
    currentCount += count
  }

  if (current.length > 0) {
    result.push({ sections: current, start: offset + 1, end: offset + currentCount })
  }

  return result
})

watch(
  () => pages.value.length,
  (total) => {
    if (total > 0 && page.value > total) {
      page.value = total
      syncPageQuery(total)
    }
  }
)

const currentPageData = computed(() => pages.value[page.value - 1] ?? pages.value[0])
const sections = computed(() => currentPageData.value?.sections ?? [])
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="text-h2 text-fg font-semibold">{{ t.components.title }}</h1>
      <div class="flex min-w-0 flex-wrap items-center gap-2">
        <tact-search-field
          v-model="query"
          size="sm"
          :placeholder="t.nav.filterComponents"
          class="w-full sm:w-52"
        />
        <tact-select
          v-model="activeCategory"
          :options="categoryOptions"
          size="sm"
          class="w-44"
          :aria-label="categoryOptions[0]?.label"
        />
        <tact-button
          size="sm"
          color="neutral"
          :variant="alphabetical ? 'soft' : 'ghost'"
          :icon="ArrowDownAZ"
          :aria-pressed="alphabetical"
          :aria-label="ru ? 'По алфавиту' : 'Alphabetical'"
          :title="ru ? 'По алфавиту' : 'Alphabetical'"
          @click="alphabetical = !alphabetical"
        />
        <div class="bg-surface-100 flex gap-1 rounded-(--ui-radius-lg) p-1">
          <tact-button
            v-for="view in [false, true]"
            :key="String(view)"
            size="xs"
            color="neutral"
            :variant="compact === view ? 'outline' : 'ghost'"
            :icon="view ? List : LayoutGrid"
            :aria-pressed="compact === view"
            :aria-label="view ? (ru ? 'Список' : 'List') : ru ? 'Галерея' : 'Gallery'"
            @click="compact = view"
          />
        </div>
      </div>
    </div>
    <section
      v-for="section in sections"
      :key="section.label"
      class="space-y-3"
    >
      <h2
        v-if="section.label"
        class="text-fg flex flex-wrap items-center gap-2 text-sm font-semibold"
      >
        <tact-icon
          :icon="section.entries[0]!.icon"
          :size="16"
          class="text-fg-500"
        />
        {{ section.label }}
        <span class="text-fg-500 text-xs font-normal tabular-nums">
          {{ section.entries.length }}
        </span>
        <tact-status-badge
          v-if="section.addon"
          size="xxs"
          color="primary"
          variant="soft"
          :label="section.addon"
        />
      </h2>
      <div
        :class="
          compact
            ? 'divide-border-100 border-border-200 bg-surface divide-y rounded-(--ui-card-radius) border'
            : 'gallery'
        "
      >
        <a
          v-for="item in section.entries"
          :key="item.name"
          :href="'#/component/' + item.name"
          class="group min-w-0 transition-colors focus-visible:outline-2 focus-visible:outline-primary"
          :class="
            compact
              ? 'hover:bg-surface-hover flex items-center gap-4 px-4 py-3'
              : 'bg-surface border-border-200 hover:border-primary grid grid-rows-[11rem_auto] overflow-hidden rounded-(--ui-card-radius) border'
          "
          @click.exact.prevent="emit('navigate', 'component/' + item.name)"
        >
          <div
            v-if="!compact"
            class="stage relative border-border-100 flex items-center justify-center overflow-hidden border-b p-4"
            inert
          >
            <div
              v-if="canvasPreviewWidth(item.name)"
              v-fit-canvas="canvasPreviewWidth(item.name)"
              class="canvas-viewport"
            >
              <div class="canvas-inner">
                <component-preview
                  inline
                  :name="item.name"
                  :values="previewValues.get(item.name)"
                  :text="slotText[item.name] ?? ''"
                  :theme="props.theme"
                  :dark="props.dark"
                />
              </div>
            </div>
            <div
              v-else-if="canRenderMiniPreview(item.name)"
              class="sample"
              v-fit
            >
              <component-preview
                inline
                :name="item.name"
                :values="previewValues.get(item.name)"
                :text="slotText[item.name] ?? ''"
                :theme="props.theme"
                :dark="props.dark"
              />
            </div>
            <preview-frame
              v-else
              thumbnail
              class="thumbnail-frame"
              :name="item.name"
              :values="previewValues.get(item.name) ?? {}"
              :text="slotText[item.name] ?? ''"
              :theme="props.theme"
              :dark="props.dark"
            />
          </div>
          <div
            :class="
              compact
                ? 'flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4 gap-y-1'
                : 'relative px-4 py-3'
            "
          >
            <span
              class="text-fg group-hover:text-primary-500 block text-sm font-semibold wrap-anywhere"
              :class="compact ? 'sm:w-52' : 'pe-5'"
            >
              {{ item.name.replace(/^Tact/, "") }}
            </span>
            <span
              class="text-fg-500 text-xs leading-relaxed"
              :class="compact ? 'min-w-0 flex-1 basis-56' : 'mt-1 line-clamp-2'"
            >
              {{ item.description || item.name }}
            </span>
            <tact-icon
              :icon="ArrowUpRight"
              :size="15"
              class="text-fg-500 group-hover:text-primary"
              :class="compact ? 'ms-auto' : 'absolute end-4 top-3.5'"
            />
          </div>
        </a>
      </div>
    </section>
    <tact-pagination
      v-if="pages.length > 1 && currentPageData"
      :page="page"
      :page-size="PAGE_SIZE"
      :total="sortedItems.length"
      :total-pages="pages.length"
      :range-start="currentPageData.start"
      :range-end="currentPageData.end"
      @update:page="handlePageChange"
    />
    <tact-empty-state
      v-if="!items.length"
      :title="t.nav.noMatches"
      :description="t.nav.tryAnotherName"
      :icon="SearchX"
    />
  </div>
</template>

<style scoped>
.gallery {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
  gap: 1rem;
}
.stage {
  background-color: var(--ui-surface-50);
  background-image: radial-gradient(
    color-mix(in srgb, var(--ui-fg) 10%, transparent) 0.8px,
    transparent 1px
  );
  background-size: 14px 14px;
  content-visibility: auto;
}
.thumbnail-frame {
  position: absolute;
  inset: 0;
  width: 180%;
  height: 180%;
  transform: scale(calc(1 / 1.8));
  transform-origin: top left;
}
.sample {
  width: 100%;
  min-width: 0;
  transform: scale(var(--preview-scale, 1));
}
.canvas-viewport {
  position: absolute;
  inset: 0.75rem 0.75rem 0 0.75rem;
  overflow: hidden;
}
.canvas-inner {
  width: var(--canvas-w, 720px);
  transform: scale(var(--canvas-scale, 0.35));
  transform-origin: top left;
}
</style>
