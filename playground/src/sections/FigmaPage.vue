<script setup lang="ts">
import { watch } from "vue"
import type { UiPreset } from "../../../src"
import StudioFigmaWorkspace from "../components/themeStudio/StudioFigmaWorkspace.vue"
import { usePlaygroundI18n } from "../i18n"
import type { CuratedTheme } from "../themeStudio/curatedThemes"
import { useThemeStudioDraft } from "../themeStudio/draft"
import type { SiteTheme } from "../themeStudio/siteTheme"

const props = withDefaults(
  defineProps<{
    theme: SiteTheme
    activeCuratedId?: string
    liveSiteTheme?: boolean
  }>(),
  {
    activeCuratedId: "",
    liveSiteTheme: true
  }
)

const emit = defineEmits<{
  "select-preset": [preset: UiPreset]
  "select-curated": [theme: CuratedTheme]
  "update:live-site-theme": [value: boolean]
  "apply-site-theme": []
  "reset-site-theme": []
}>()

const { lang } = usePlaygroundI18n()
const editor = useThemeStudioDraft(props.theme)

const handleSelectPreset = (preset: UiPreset) => {
  editor.rebase(preset, false)
  emit("select-preset", preset)
}

const handleSelectCurated = (entry: CuratedTheme) => {
  editor.replace(entry.draft)
  emit("select-curated", entry)
}

watch(
  () => props.theme,
  (next) => {
    editor.replaceTheme(next)
  }
)
</script>

<template>
  <section class="bg-surface flex h-[calc(100dvh-3.5rem)] min-h-0 w-full flex-col overflow-hidden">
    <studio-figma-workspace
      :editor="editor"
      :lang="lang"
      :active-curated-id="props.activeCuratedId"
      :live-site-theme="props.liveSiteTheme"
      @select-preset="handleSelectPreset"
      @select-curated="handleSelectCurated"
      @update:live-site-theme="(value) => emit('update:live-site-theme', value)"
      @apply-site-theme="() => emit('apply-site-theme')"
      @reset-site-theme="() => emit('reset-site-theme')"
    />
  </section>
</template>
