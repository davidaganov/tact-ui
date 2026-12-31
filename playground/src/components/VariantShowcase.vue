<script setup lang="ts">
import type { Entry } from "virtual:pure-catalog"
import { computed } from "vue"
import { TactCard, type UiTheme } from "../../../src"
import { usePlaygroundI18n } from "../i18n"
import { choices, isOverlay, isViewportIsolated } from "../samples"
import ComponentPreview from "./ComponentPreview.vue"

const props = defineProps<{
  entry: Entry
  theme: UiTheme
  dark: boolean
  text: string
}>()

const emit = defineEmits<{
  apply: [patch: Record<string, string | boolean>]
}>()

const { t } = usePlaygroundI18n()

const findField = (name: string) => props.entry.props.find((p) => p.name === name)

const variantChoices = computed(() => {
  const f = findField("variant")
  return f ? choices(f) : []
})

const sizeChoices = computed(() => {
  const f = findField("size")
  return f ? choices(f) : []
})

const colorChoices = computed(() => {
  const f = findField("color")
  return f ? choices(f) : []
})

const hasDisabled = computed(
  () => props.entry.name !== "TactTour" && Boolean(findField("disabled"))
)
const hasLoading = computed(() => Boolean(findField("loading")))
function applyState(state?: "disabled" | "loading") {
  const patch: Record<string, boolean> = {}
  if (hasDisabled.value) patch.disabled = state === "disabled"
  if (hasLoading.value) patch.loading = state === "loading"
  emit("apply", patch)
}
const labelPositions = computed(() => {
  const field = findField("labelPosition")
  return field ? choices(field) : []
})

const isBlockShowcase = computed(() => {
  const name = props.entry.name
  return (
    name.endsWith("Chart") ||
    [
      "TactSparkline",
      "TactCodeBlock",
      "TactCodeDiff",
      "TactTerminalBlock",
      "TactRichEditor",
      "TactDataGrid",
      "TactDataTable",
      "TactSchemaForm",
      "TactFormWizard",
      "TactFieldArray",
      "TactAutoForm",
      "TactKanbanBoard",
      "TactMap",
      "TactScheduler",
      "TactMotionMarquee",
      "TactMotionDrawerStack",
      "TactMotionScrollProgress",
      "TactMotionCard",
      "TactMotionExpandCard",
      "TactMotionTabs",
      "TactMotionReorder",
      "TactMotionPresence",
      "TactMotionScrollReveal",
      "TactStaggerList",
      "TactAlert",
      "TactProgressBar",
      "TactRange",
      "TactSliderArea",
      "TactColorArea",
      "TactColorSlider",
      "TactAccordion",
      "TactTree",
      "TactSplitter",
      "TactListGroup",
      "TactImageCropper",
      "TactVideoPlayer",
      "TactAudioWaveform",
      "TactPdfViewer",
      "TactQrScanner",
      "TactGanttChart",
      "TactModelViewer",
      "TactConfetti"
    ].includes(name)
  )
})

const hasShowcase = computed(
  () =>
    !isOverlay(props.entry.name) &&
    !isViewportIsolated(props.entry.name) &&
    !["TactHeroSection", "TactMotionScrollProgress"].includes(props.entry.name) &&
    (variantChoices.value.length > 1 ||
      sizeChoices.value.length > 1 ||
      colorChoices.value.length > 1 ||
      hasDisabled.value ||
      hasLoading.value)
)
</script>

<template>
  <tact-card
    v-if="hasShowcase"
    id="variants"
    class="scroll-mt-20 space-y-6"
  >
    <div class="border-border-100 border-b pb-3">
      <h2 class="text-h4 text-fg-900 font-semibold">{{ t.components.variantsGallery }}</h2>
      <p class="text-fg-500 mt-0.5 text-xs">{{ t.components.variantsGalleryHint }}</p>
    </div>

    <div
      v-if="labelPositions.length"
      class="space-y-2.5"
    >
      <h3 class="text-body-sm text-fg-700 font-medium">labelPosition</h3>
      <div class="grid gap-3 sm:grid-cols-3">
        <button
          v-for="labelPosition in labelPositions"
          :key="labelPosition"
          type="button"
          class="border-border-200 bg-surface-50 hover:border-primary/50 flex flex-col justify-between gap-3 rounded-lg border p-4 text-left"
          @click="emit('apply', { labelPosition })"
        >
          <component-preview
            inert
            inline
            :name="props.entry.name"
            :values="{ labelPosition }"
            :text="props.text"
            :theme="props.theme"
            :dark="props.dark"
          />
          <span class="text-fg-500 font-mono text-xs">{{ labelPosition }}</span>
        </button>
      </div>
    </div>

    <div
      v-if="variantChoices.length > 1"
      class="space-y-2.5"
    >
      <h3 class="text-body-sm text-fg-700 font-medium">{{ t.components.variants }}</h3>
      <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <button
          v-for="variant in variantChoices"
          :key="variant"
          type="button"
          class="border-border-200 bg-surface-50 hover:border-primary/50 group flex flex-col items-center justify-between gap-3 rounded-lg border p-4 text-left transition-colors"
          @click="emit('apply', { variant })"
        >
          <component-preview
            inline
            :name="props.entry.name"
            :values="{ variant }"
            :text="props.text"
            :theme="props.theme"
            :dark="props.dark"
          />
          <span class="text-fg-500 group-hover:text-primary font-mono text-xs">{{ variant }}</span>
        </button>
      </div>
    </div>

    <div
      v-if="sizeChoices.length > 1"
      class="space-y-2.5"
    >
      <h3 class="text-body-sm text-fg-700 font-medium">{{ t.components.sizes }}</h3>
      <div
        class="border-border-200 bg-surface-50 flex flex-wrap items-end gap-4 rounded-lg border p-4"
      >
        <button
          v-for="size in sizeChoices"
          :key="size"
          type="button"
          class="group flex flex-col items-center gap-2 rounded-md p-1.5 text-left transition-colors hover:bg-surface"
          @click="emit('apply', { size })"
        >
          <component-preview
            inline
            :name="props.entry.name"
            :values="{ size }"
            :text="props.text"
            :theme="props.theme"
            :dark="props.dark"
          />
          <span class="text-fg-500 group-hover:text-primary font-mono text-xs">{{ size }}</span>
        </button>
      </div>
    </div>

    <div
      v-if="colorChoices.length > 1"
      class="space-y-2.5"
    >
      <h3 class="text-body-sm text-fg-700 font-medium">{{ t.components.colors }}</h3>
      <div
        :class="
          isBlockShowcase
            ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
            : 'border-border-200 bg-surface-50 flex flex-wrap items-center gap-3 rounded-lg border p-4'
        "
      >
        <button
          v-for="color in colorChoices"
          :key="color"
          type="button"
          class="group flex flex-col items-center gap-2 text-left transition-colors"
          :class="
            isBlockShowcase
              ? 'border-border-200 bg-surface-50 hover:border-primary/50 w-full min-w-0 justify-between overflow-hidden rounded-lg border p-4'
              : 'rounded-md p-1.5 hover:bg-surface'
          "
          @click="
            emit(
              'apply',
              props.entry.name === 'TactCard' ? { variant: 'tinted', color } : { color }
            )
          "
        >
          <component-preview
            inline
            :name="props.entry.name"
            :values="props.entry.name === 'TactCard' ? { variant: 'tinted', color } : { color }"
            :text="props.text"
            :theme="props.theme"
            :dark="props.dark"
          />
          <span class="text-fg-500 group-hover:text-primary font-mono text-xs">{{ color }}</span>
        </button>
      </div>
    </div>

    <div
      v-if="hasDisabled || hasLoading"
      class="space-y-2.5"
    >
      <h3 class="text-body-sm text-fg-700 font-medium">{{ t.components.interactiveStates }}</h3>
      <div
        :class="
          isBlockShowcase
            ? 'grid gap-4 md:grid-cols-2'
            : 'border-border-200 bg-surface-50 flex flex-wrap items-center gap-4 rounded-lg border p-4'
        "
      >
        <button
          type="button"
          class="group flex flex-col items-center gap-2 text-left transition-colors"
          :class="
            isBlockShowcase
              ? 'border-border-200 bg-surface-50 hover:border-primary/50 w-full min-w-0 justify-between overflow-hidden rounded-lg border p-4'
              : 'rounded-md p-1.5 hover:bg-surface'
          "
          @click="applyState()"
        >
          <component-preview
            inline
            :name="props.entry.name"
            :values="{}"
            :text="props.text"
            :theme="props.theme"
            :dark="props.dark"
          />
          <span class="text-fg-500 group-hover:text-primary font-mono text-xs">default</span>
        </button>

        <button
          v-if="hasLoading"
          type="button"
          class="group flex flex-col items-center gap-2 text-left transition-colors"
          :class="
            isBlockShowcase
              ? 'border-border-200 bg-surface-50 hover:border-primary/50 w-full min-w-0 justify-between overflow-hidden rounded-lg border p-4'
              : 'rounded-md p-1.5 hover:bg-surface'
          "
          @click="applyState('loading')"
        >
          <component-preview
            inline
            :name="props.entry.name"
            :values="{ loading: true }"
            :text="props.text"
            :theme="props.theme"
            :dark="props.dark"
          />
          <span class="text-fg-500 group-hover:text-primary font-mono text-xs">loading</span>
        </button>

        <button
          v-if="hasDisabled"
          type="button"
          class="group flex flex-col items-center gap-2 text-left transition-colors"
          :class="
            isBlockShowcase
              ? 'border-border-200 bg-surface-50 hover:border-primary/50 w-full min-w-0 justify-between overflow-hidden rounded-lg border p-4'
              : 'rounded-md p-1.5 hover:bg-surface'
          "
          @click="applyState('disabled')"
        >
          <component-preview
            inline
            :name="props.entry.name"
            :values="{ disabled: true }"
            :text="props.text"
            :theme="props.theme"
            :dark="props.dark"
          />
          <span class="text-fg-500 group-hover:text-primary font-mono text-xs">disabled</span>
        </button>
      </div>
    </div>
  </tact-card>
</template>
