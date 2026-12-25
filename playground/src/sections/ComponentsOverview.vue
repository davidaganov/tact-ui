<script setup lang="ts">
import catalog from "virtual:pure-catalog"
import { computed, ref } from "vue"
import { ArrowUpRight, SearchX } from "@lucide/vue"
import {
  TactButton,
  TactEmptyState,
  TactIcon,
  TactSearchField,
  TactStatusBadge,
  TactTabStrip,
  type UiTheme
} from "../../../src"
import ComponentPreview from "../components/ComponentPreview.vue"
import { usePlaygroundI18n } from "../i18n"
import { catalogCategories } from "../navigation"
import { isOverlay, slotText } from "../samples"
import AppearanceSection from "./AppearanceSection.vue"
import Foundations from "./Foundations.vue"

const props = defineProps<{ theme: UiTheme; dark: boolean }>()
const emit = defineEmits<{ navigate: [id: string] }>()

const { t } = usePlaygroundI18n()
const tab = ref<"catalog" | "matrix" | "defaults">("catalog")
const activeCategory = ref("all")
const query = ref("")

const catalogMap = new Map(catalog.map((entry) => [entry.name, entry]))

const SKIP_MINI_PREVIEW = new Set([
  "TactAppShell",
  "TactSplitLayout",
  "TactSidebar",
  "TactStatusPage",
  "TactLoadingScreen",
  "TactOfflineBanner",
  "TactHeroSection",
  "TactCommandPalette",
  "TactToastContainer",
  "TactImagesPanel",
  "TactDateRangePicker",
  "TactDataTable",
  "TactScrollBlock",
  "TactTransition",
  "TactReveal",
  "TactTable"
])

const translateGroup = (group: string) => {
  const map: Record<string, string> = {
    Inputs: t.value.nav.inputs,
    Navigation: t.value.nav.navigation,
    "Data & Display": t.value.nav.dataDisplay,
    "Typography & Headers": t.value.nav.typographyHeaders,
    Overlays: t.value.nav.overlays,
    "Filters & Media": t.value.nav.filtersMedia,
    "Layouts & Blocks": t.value.nav.layoutsBlocks
  }
  return map[group] ?? group
}

const canRenderMiniPreview = (name: string) => !isOverlay(name) && !SKIP_MINI_PREVIEW.has(name)

const items = computed(() => {
  const q = query.value.trim().toLowerCase()
  return catalogCategories
    .filter((cat) => activeCategory.value === "all" || cat.group === activeCategory.value)
    .flatMap((cat) =>
      cat.names.map((name) => {
        const entry = catalogMap.get(name)
        return {
          name,
          group: cat.group,
          groupLabel: translateGroup(cat.group),
          icon: cat.icon,
          description: (t.value.componentDescriptions as Record<string, string>)[name] ?? "",
          propsCount: entry?.props.length ?? 0,
          partsCount: entry?.parts.length ?? 0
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
</script>

<template>
  <div class="space-y-6">
    <div class="border-border-100 flex flex-wrap items-end justify-between gap-4 border-b pb-4">
      <div>
        <h1 class="text-h2 text-fg-900 font-semibold">{{ t.components.title }}</h1>
        <p class="text-body-sm text-fg-500 mt-1">
          {{ t.components.subtitle }}
        </p>
      </div>
      <div class="min-w-0 overflow-x-auto">
        <tact-tab-strip
          v-model="tab"
          rounded="md"
          :options="[
            { value: 'catalog', label: t.components.catalog },
            { value: 'matrix', label: t.components.variantMatrix },
            { value: 'defaults', label: t.components.globalDefaults }
          ]"
        />
      </div>
    </div>

    <div
      v-if="tab === 'catalog'"
      class="space-y-5"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-1.5">
          <tact-button
            size="xs"
            :color="activeCategory === 'all' ? 'primary' : 'neutral'"
            :variant="activeCategory === 'all' ? 'soft' : 'ghost'"
            @click="activeCategory = 'all'"
          >
            {{ t.components.allCategories }}
          </tact-button>
          <tact-button
            v-for="cat in catalogCategories"
            :key="cat.group"
            size="xs"
            :color="activeCategory === cat.group ? 'primary' : 'neutral'"
            :variant="activeCategory === cat.group ? 'soft' : 'ghost'"
            @click="activeCategory = cat.group"
          >
            {{ translateGroup(cat.group) }}
          </tact-button>
        </div>

        <tact-search-field
          v-model="query"
          size="sm"
          :placeholder="t.nav.filterComponents"
          class="w-full sm:w-64"
        />
      </div>

      <div
        v-if="items.length"
        class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <a
          v-for="item in items"
          :key="item.name"
          :href="`#/component/${item.name}`"
          class="border-border-200 bg-surface hover:border-primary/50 group flex flex-col overflow-hidden rounded-(--ui-card-radius) border transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
          @click.prevent="emit('navigate', `component/${item.name}`)"
        >
          <div
            class="border-border-100 bg-surface-50 relative flex h-32 items-center justify-center overflow-hidden border-b p-4"
          >
            <div
              v-if="canRenderMiniPreview(item.name)"
              inert
              class="flex w-full max-w-[240px] scale-90 items-center justify-center"
            >
              <component-preview
                inline
                :name="item.name"
                :text="slotText[item.name] ?? ''"
                :theme="props.theme"
                :dark="props.dark"
              />
            </div>
            <div
              v-else
              class="text-fg-500 flex flex-col items-center gap-1.5"
            >
              <tact-icon
                :icon="item.icon"
                :size="24"
              />
              <span class="font-mono text-[11px]">{{ item.groupLabel }}</span>
            </div>
          </div>

          <div class="flex flex-1 flex-col justify-between gap-2 px-4 py-3">
            <div class="min-w-0">
              <div class="flex items-center justify-between gap-2">
                <div class="flex min-w-0 items-center gap-1.5">
                  <span
                    class="text-body-sm text-fg-900 group-hover:text-primary truncate font-semibold"
                  >
                    {{ item.name }}
                  </span>
                  <tact-icon
                    :icon="ArrowUpRight"
                    :size="14"
                    class="text-fg-400 group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  />
                </div>
                <tact-status-badge
                  size="xxs"
                  color="neutral"
                  variant="soft"
                  :label="item.groupLabel"
                />
              </div>
              <p
                v-if="item.description"
                class="text-fg-500 mt-1 line-clamp-2 text-xs leading-relaxed"
              >
                {{ item.description }}
              </p>
            </div>
            <p class="text-fg-500 font-mono text-[11px] tabular-nums">
              {{ item.propsCount }} {{ t.components.propsCount }}
            </p>
          </div>
        </a>
      </div>

      <tact-empty-state
        v-else
        :title="t.nav.noMatches"
        :description="t.nav.tryAnotherName"
        :icon="SearchX"
      />
    </div>

    <foundations
      v-else-if="tab === 'matrix'"
      :matrix="true"
      :theme="props.theme"
    />

    <appearance-section v-else />
  </div>
</template>
