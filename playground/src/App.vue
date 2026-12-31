<script setup lang="ts">
import type catalog from "virtual:pure-catalog"
import { computed, defineAsyncComponent, onMounted, onUnmounted, ref, shallowRef, watch } from "vue"
import { Globe, Menu, Moon, Search, Sun } from "@lucide/vue"
import {
  resolveUiTheme,
  TactButton,
  TactDropdown,
  TactIcon,
  TactKbd,
  TactProvider,
  TactScrollBlock,
  TactToastContainer,
  type UiDropdownItem,
  type UiPreset,
  useTheme
} from "../../src"
import { type PlaygroundLang, usePlaygroundI18n } from "./i18n"
import { THEME_TABS, type ThemeTab, TOP_NAV, type TopSection } from "./navigation"
import ThemeStudio from "./sections/ThemeStudio.vue"
import { type CuratedTheme, resolveCuratedTheme } from "./themeStudio/curatedThemes"
import {
  parseThemeStudioDraft,
  resolveThemeStudioDraft,
  THEME_STUDIO_DRAFT_KEY,
  type ThemeStudioDraft
} from "./themeStudio/draft"
import { parseSiteTheme, resolveSiteTheme, type SiteTheme } from "./themeStudio/siteTheme"
import uiConfig from "./ui.config"

const PlaygroundCommandPalette = defineAsyncComponent(
  () => import("./components/PlaygroundCommandPalette.vue")
)
const PlaygroundSidebar = defineAsyncComponent(() => import("./components/PlaygroundSidebar.vue"))
const ComponentsOverview = defineAsyncComponent(() => import("./sections/ComponentsOverview.vue"))
const Explorer = defineAsyncComponent(() => import("./sections/Explorer.vue"))
const FigmaPage = defineAsyncComponent(() => import("./sections/FigmaPage.vue"))

const LOCALE_OPTIONS = computed<UiDropdownItem[]>(() => [
  { value: "ru", label: "Русский", checked: lang.value === "ru" },
  { value: "en", label: "English", checked: lang.value === "en" }
])

const SITE_THEME_KEY = "tact-ui:site-theme:v1"
const LIVE_SITE_THEME_KEY = "tact-ui:studio-live-site:v1"
const DEFAULT_SITE_THEME = resolveUiTheme({ preset: "minimal" })

const loadSiteTheme = (): SiteTheme => {
  if (typeof window === "undefined") return DEFAULT_SITE_THEME
  try {
    const raw = window.localStorage.getItem(SITE_THEME_KEY)
    if (!raw) return DEFAULT_SITE_THEME
    return parseSiteTheme(JSON.parse(raw)) ?? DEFAULT_SITE_THEME
  } catch {
    return DEFAULT_SITE_THEME
  }
}

const loadLiveSiteTheme = (): boolean => {
  if (typeof window === "undefined") return true
  try {
    const raw = window.localStorage.getItem(LIVE_SITE_THEME_KEY)
    return raw === null ? true : raw !== "0"
  } catch {
    return true
  }
}

const loadStudioTheme = (): SiteTheme => {
  if (typeof window === "undefined") return loadSiteTheme()
  try {
    const raw = window.localStorage.getItem(THEME_STUDIO_DRAFT_KEY)
    if (raw) {
      const draft = parseThemeStudioDraft(JSON.parse(raw))
      if (draft) {
        return {
          ...resolveThemeStudioDraft(draft),
          tokens: draft.overrides.tokens
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return loadSiteTheme()
}

const persistStudioDraft = (draft: ThemeStudioDraft) => {
  try {
    window.localStorage.setItem(THEME_STUDIO_DRAFT_KEY, JSON.stringify(draft))
  } catch {
    // ignore storage errors
  }
}

const { lang, t, kitLocale, setLang } = usePlaygroundI18n()
const mobileSidebarOpen = ref(false)
const commandPaletteMounted = ref(false)
const commandPaletteOpen = ref(false)
const studioFullscreen = ref(false)
const liveSiteTheme = ref<boolean>(loadLiveSiteTheme())
const theme = ref<SiteTheme>(loadStudioTheme())
const siteTheme = ref<SiteTheme>(liveSiteTheme.value ? theme.value : loadSiteTheme())
const activeCuratedId = ref("")
const pendingPreset = ref<UiPreset | null>(null)
const pendingCurated = ref<CuratedTheme | null>(null)

const handleSelectPreviewPreset = (preset: UiPreset) => {
  activeCuratedId.value = ""
  if (topSection.value === "themes") {
    pendingPreset.value = preset
  } else {
    persistStudioDraft({ version: 2, basePreset: preset, overrides: {} })
    theme.value = resolveUiTheme({ preset })
  }
}

const handleSelectPreviewCurated = (entry: CuratedTheme) => {
  activeCuratedId.value = entry.id
  if (topSection.value === "themes") {
    pendingCurated.value = entry
  } else {
    persistStudioDraft(entry.draft)
    theme.value = { ...resolveCuratedTheme(entry), tokens: entry.draft.overrides.tokens }
  }
}
const config = computed(() => ({
  ...uiConfig,
  ...siteTheme.value,
  locale: kitLocale.value
}))

const handleApplySiteTheme = (next: SiteTheme) => {
  const resolved = resolveSiteTheme(next)
  siteTheme.value = resolved
  try {
    window.localStorage.setItem(SITE_THEME_KEY, JSON.stringify(resolved))
  } catch {
    // ignore storage errors
  }
}

const handleResetSiteTheme = () => {
  liveSiteTheme.value = false
  siteTheme.value = DEFAULT_SITE_THEME
  try {
    window.localStorage.removeItem(SITE_THEME_KEY)
  } catch {
    // ignore storage errors
  }
}

const handleSetDark = (dark: boolean) => {
  if (isDark.value !== dark) toggleTheme()
}

watch(liveSiteTheme, (enabled) => {
  try {
    window.localStorage.setItem(LIVE_SITE_THEME_KEY, enabled ? "1" : "0")
  } catch {
    // ignore storage errors
  }
  if (enabled) handleApplySiteTheme(theme.value)
})

watch(theme, (next) => {
  if (liveSiteTheme.value) handleApplySiteTheme(next)
})
const { isDark, toggleTheme } = useTheme({ storageKey: false, applyAccent: false })

const route = ref("themes")

const topSection = computed<TopSection>(() => {
  if (route.value === "figma") return "figma"
  if (route.value === "components" || route.value.startsWith("component/")) return "components"
  return "themes"
})

const activeThemeTab = computed<ThemeTab>({
  get: () => {
    if (!route.value.startsWith("themes/")) return "overview"
    const sub = route.value.slice(7) as ThemeTab
    return THEME_TABS.some((item) => item.value === sub) ? sub : "overview"
  },
  set: (tab) => {
    handleNavigate(tab === "overview" ? "themes" : `themes/${tab}`)
  }
})

type CatalogEntry = (typeof catalog)[number]

const catalogEntries = shallowRef<readonly CatalogEntry[]>([])
const ensureCatalog = async () => {
  if (catalogEntries.value.length > 0) return catalogEntries.value
  const mod = await import("virtual:pure-catalog")
  catalogEntries.value = mod.default
  return catalogEntries.value
}

const activeComponentEntry = computed(() =>
  catalogEntries.value.find((item) => route.value === "component/" + item.name)
)

const navLabel = (id: TopSection) => t.value.nav[id]

const readRoute = () => {
  // Normalize direct links before the outline reads the hash route.
  if (location.hash.startsWith("#component/")) {
    history.replaceState(history.state, "", "#/" + location.hash.slice(1))
  }
  const [hash = ""] = location.hash.replace(/^#\/?/, "").split(/[?#]/, 1)
  if (hash.startsWith("component/") && route.value === hash) return
  if (hash === "figma") {
    route.value = "figma"
  } else if (hash === "components" || hash === "matrix" || hash === "appearance") {
    route.value = "components"
  } else if (hash.startsWith("component/")) {
    route.value = hash
    void ensureCatalog().then((items) => {
      if (!items.some((c) => "component/" + c.name === hash)) {
        route.value = "components"
      } else {
        const entry = items.find((c) => "component/" + c.name === hash)
        if (entry) document.title = `${entry.name} · TactUI`
      }
    })
  } else if (hash.startsWith("themes/")) {
    const sub = hash.slice(7) as ThemeTab
    route.value = THEME_TABS.some((item) => item.value === sub) ? hash : "themes"
  } else if (THEME_TABS.some((item) => item.value === hash)) {
    route.value = `themes/${hash}`
  } else {
    route.value = "themes"
  }

  mobileSidebarOpen.value = false
  const titleLabel =
    activeComponentEntry.value?.name ??
    (topSection.value === "figma"
      ? t.value.nav.figma
      : topSection.value === "components"
        ? t.value.nav.components
        : t.value.nav.themes)
  document.title = `${titleLabel} · TactUI`
  const viewport = document.querySelector<HTMLElement>(
    "[data-playground-components-scroll] [data-reka-scroll-area-viewport]"
  )
  viewport?.scrollTo({ top: 0, behavior: "instant" })
}

const handleNavigate = (id: string) => {
  location.hash = "/" + id
  mobileSidebarOpen.value = false
}

const handleSelectLocale = (value: string) => {
  if (value === "ru" || value === "en") {
    setLang(value as PlaygroundLang)
  }
}

const handleOpenMobileSidebar = () => {
  mobileSidebarOpen.value = true
}

const handleCloseMobileSidebar = () => {
  mobileSidebarOpen.value = false
}

const handleOpenCommandPalette = () => {
  commandPaletteMounted.value = true
  commandPaletteOpen.value = true
}

// The palette is loaded when it is first opened, so it cannot listen for its own shortcut before that
const handlePaletteShortcut = (event: KeyboardEvent) => {
  if (commandPaletteOpen.value || event.code !== "KeyK" || !(event.ctrlKey || event.metaKey)) return
  event.preventDefault()
  handleOpenCommandPalette()
}

readRoute()

onMounted(() => {
  window.addEventListener("hashchange", readRoute)
  window.addEventListener("keydown", handlePaletteShortcut)
})

onUnmounted(() => {
  window.removeEventListener("hashchange", readRoute)
  window.removeEventListener("keydown", handlePaletteShortcut)
})
</script>

<template>
  <tact-provider v-bind="config">
    <div
      data-playground-shell
      class="ui-background bg-background text-fg-900 h-dvh overflow-hidden"
    >
      <header
        class="border-border-200 bg-surface fixed top-0 right-0 left-0 z-40 isolate flex h-14 items-center justify-between gap-1 border-b px-2 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] sm:gap-4 sm:px-4"
        :class="topSection === 'themes' && studioFullscreen ? '-translate-y-full' : 'translate-y-0'"
      >
        <div class="flex items-center gap-1 sm:gap-6">
          <div class="flex items-center gap-2">
            <tact-button
              v-if="topSection === 'components'"
              class="lg:hidden"
              variant="ghost"
              size="sm"
              :icon="Menu"
              :aria-label="t.nav.toggleNav"
              @click="handleOpenMobileSidebar"
            />
            <a
              class="text-fg-900 hidden items-center gap-2 font-semibold tracking-tight sm:flex"
              href="#/themes"
            >
              <svg
                class="text-fg-900 size-6 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="2"
                  y="2"
                  width="20"
                  height="20"
                  rx="6"
                  stroke="currentColor"
                  stroke-width="1.75"
                />
                <rect
                  x="6.5"
                  y="6.5"
                  width="11"
                  height="11"
                  rx="3"
                  stroke="currentColor"
                  stroke-width="1.5"
                  opacity="0.45"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="2.25"
                  fill="currentColor"
                />
              </svg>
              <span class="text-body-md text-fg-900 hidden font-semibold sm:inline">TactUI</span>
            </a>
          </div>

          <nav
            aria-label="Primary"
            class="flex items-center gap-1"
          >
            <tact-button
              v-for="item in TOP_NAV"
              :key="item.id"
              size="sm"
              class="max-sm:w-(--ui-control-h-sm) max-sm:px-0"
              :href="'#/' + item.id"
              :color="topSection === item.id ? 'primary' : 'neutral'"
              :variant="topSection === item.id ? 'soft' : 'ghost'"
              :aria-current="topSection === item.id ? 'page' : undefined"
              :aria-label="navLabel(item.id)"
              @click.prevent="() => handleNavigate(item.id)"
            >
              <tact-icon
                class="sm:hidden"
                :icon="item.icon"
                :size="16"
              />
              <span class="hidden sm:inline">{{ navLabel(item.id) }}</span>
            </tact-button>
          </nav>
        </div>

        <div class="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            class="border-(--ui-field-border) bg-surface-100 text-fg-500 hover:border-border-300 hover:bg-surface-200 hover:text-fg focus-visible:ring-primary hidden h-(--ui-button-height-sm) w-44 max-w-full cursor-pointer items-center justify-between gap-2 rounded-(--ui-input-radius) border px-2.5 text-xs transition-colors focus-visible:ring-2 focus-visible:outline-none sm:flex md:w-52 lg:w-60"
            @click="handleOpenCommandPalette"
          >
            <span class="flex min-w-0 items-center gap-2">
              <tact-icon
                class="text-fg-500 shrink-0"
                :icon="Search"
                :size="14"
              />
              <span class="truncate">{{ t.nav.search }}</span>
            </span>
            <tact-kbd
              size="xs"
              class="bg-surface shrink-0"
            >
              Ctrl + K
            </tact-kbd>
          </button>
          <tact-button
            variant="ghost"
            color="neutral"
            size="sm"
            class="sm:hidden"
            icon
            :prepend-icon="Search"
            :title="t.nav.search"
            :aria-label="t.nav.search"
            @click="handleOpenCommandPalette"
          />
          <tact-dropdown
            :items="LOCALE_OPTIONS"
            align="end"
            size="sm"
            trigger-as-child
            @select="handleSelectLocale"
          >
            <template #trigger>
              <tact-button
                variant="outline"
                color="neutral"
                size="sm"
                :prepend-icon="Globe"
                :aria-label="lang.toUpperCase()"
              >
                {{ lang.toUpperCase() }}
              </tact-button>
            </template>
          </tact-dropdown>
          <tact-button
            variant="outline"
            size="sm"
            :icon="isDark ? Sun : Moon"
            :aria-label="isDark ? t.nav.lightTheme : t.nav.darkTheme"
            :title="isDark ? t.nav.lightTheme : t.nav.darkTheme"
            @click="toggleTheme"
          />
          <tact-button
            variant="outline"
            size="sm"
            icon
            class="max-sm:hidden"
            href="https://github.com/davidaganov/tact-ui"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            title="GitHub"
          >
            <svg
              class="size-4"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
              />
            </svg>
          </tact-button>
        </div>
      </header>

      <playground-sidebar
        v-if="topSection === 'components'"
        :open="mobileSidebarOpen"
        :active-section="route"
        :preset="theme.preset"
        :active-curated-id="activeCuratedId"
        :live-site-theme="liveSiteTheme"
        @close="handleCloseMobileSidebar"
        @navigate="handleNavigate"
        @select-preset="handleSelectPreviewPreset"
        @select-curated="handleSelectPreviewCurated"
        @update:live-site-theme="(value) => (liveSiteTheme = value)"
        @apply-site-theme="() => handleApplySiteTheme(theme)"
        @reset-site-theme="handleResetSiteTheme"
      />

      <playground-command-palette
        v-if="commandPaletteMounted"
        v-model:open="commandPaletteOpen"
        @navigate="handleNavigate"
      />

      <div
        id="top"
        class="h-full min-w-0 overflow-hidden transition-[padding-top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        :class="[
          topSection === 'themes' && studioFullscreen ? 'pt-0' : 'pt-14',
          topSection === 'components' ? 'lg:pl-80' : ''
        ]"
      >
        <transition
          name="pg-page"
          mode="out-in"
        >
          <main
            v-if="topSection === 'themes'"
            key="themes"
            class="h-full w-full min-w-0"
          >
            <theme-studio
              v-model="theme"
              v-model:tab="activeThemeTab"
              v-model:preset-request="pendingPreset"
              v-model:curated="pendingCurated"
              v-model:live-site-theme="liveSiteTheme"
              v-model:fullscreen="studioFullscreen"
              :dark="isDark"
              @set-dark="handleSetDark"
              @apply-site-theme="handleApplySiteTheme"
              @reset-site-theme="handleResetSiteTheme"
              @open-component="(name) => handleNavigate('component/Tact' + name)"
              @open-figma="() => handleNavigate('figma')"
            />
          </main>

          <main
            v-else-if="topSection === 'figma'"
            key="figma"
            class="h-full w-full min-w-0"
          >
            <figma-page
              :theme="theme"
              :active-curated-id="activeCuratedId"
              :live-site-theme="liveSiteTheme"
              @select-preset="handleSelectPreviewPreset"
              @select-curated="handleSelectPreviewCurated"
              @update:live-site-theme="(value) => (liveSiteTheme = value)"
              @apply-site-theme="() => handleApplySiteTheme(theme)"
              @reset-site-theme="handleResetSiteTheme"
            />
          </main>

          <tact-scroll-block
            v-else
            key="components"
            data-playground-components-scroll
            class="h-[calc(100dvh-3.5rem)] min-h-0 w-full"
            type="hover"
          >
            <main class="mx-auto max-w-[1440px] space-y-6 px-5 py-6 sm:px-8">
              <transition
                name="pg-page"
                mode="out-in"
              >
                <explorer
                  v-if="activeComponentEntry"
                  :key="activeComponentEntry.name"
                  :entry="activeComponentEntry"
                  :theme="theme"
                  :dark="isDark"
                  @navigate="handleNavigate"
                />
                <components-overview
                  v-else
                  key="overview"
                  :theme="theme"
                  :dark="isDark"
                  @navigate="handleNavigate"
                />
              </transition>
            </main>
          </tact-scroll-block>
        </transition>
      </div>
    </div>
    <tact-toast-container />
  </tact-provider>
</template>

<style scoped>
:global(html:has([data-playground-shell])),
:global(body:has([data-playground-shell])) {
  overflow: hidden;
  scrollbar-gutter: auto;
}
.pg-page-enter-active,
.pg-page-leave-active {
  transition:
    opacity var(--ui-dur, 180ms) var(--ui-ease, cubic-bezier(0.22, 1, 0.36, 1)),
    transform var(--ui-dur, 180ms) var(--ui-ease, cubic-bezier(0.22, 1, 0.36, 1));
}
.pg-page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
.pg-page-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
@media (prefers-reduced-motion: reduce) {
  .pg-page-enter-active,
  .pg-page-leave-active {
    transition: none;
  }
}
</style>
