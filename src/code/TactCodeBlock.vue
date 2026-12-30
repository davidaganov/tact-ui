<script setup lang="ts">
import { codeToHtml } from "shiki"
import { computed, onMounted, ref, watch } from "vue"
import { Check, ChevronDown, ChevronUp, Copy } from "@lucide/vue"
import TactButton from "../components/ui/TactButton.vue"
import TactScrollBlock from "../components/ui/TactScrollBlock.vue"
import { useAddonConfig } from "../composables/useAddonConfig"
import translations from "./messages.json"

export interface CodeBlockTab {
  label: string
  code: string
  lang?: string
}

const props = withDefaults(
  defineProps<{
    code?: string
    lang?: string
    filename?: string
    tabs?: readonly CodeBlockTab[]
    showCopy?: boolean
    showLineNumbers?: boolean
    highlightLines?: readonly number[]
    collapsible?: boolean
    collapsedHeight?: string
  }>(),
  {
    code: "",
    lang: "ts",
    filename: undefined,
    tabs: () => [],
    showCopy: true,
    showLineNumbers: false,
    highlightLines: () => [],
    collapsible: false,
    collapsedHeight: "180px"
  }
)

const { messages } = useAddonConfig("code", translations)
const codeText = computed(() => messages.value.code)
const activeIndex = ref(0)
const copied = ref(false)
const expanded = ref(false)
const html = ref("")
let copyTimer: ReturnType<typeof setTimeout> | undefined

const activeCode = computed(() =>
  props.tabs.length > 0 ? (props.tabs[activeIndex.value]?.code ?? "") : props.code
)
const activeLang = computed(() =>
  props.tabs.length > 0 ? (props.tabs[activeIndex.value]?.lang ?? props.lang) : props.lang
)
const highlightSet = computed(() => new Set(props.highlightLines))
const plainLines = computed(() => activeCode.value.split("\n"))
const isCollapsed = computed(() => props.collapsible && !expanded.value)

let lastRequest = 0
const highlight = async () => {
  if (typeof window === "undefined") return
  const request = ++lastRequest
  let result = ""
  try {
    const highlighted = highlightSet.value
    const rendered = await codeToHtml(activeCode.value, {
      lang: activeLang.value,
      themes: {
        light: "github-light",
        dark: "github-dark"
      },
      defaultColor: false,
      transformers: [
        {
          line(node, line) {
            if (highlighted.has(line)) {
              node.properties["data-highlighted"] = "true"
            }
          }
        }
      ]
    })
    result = rendered.replace(/<\/span>\r?\n<span class="line"/g, '</span><span class="line"')
  } catch {
    // An unknown language stays plain text
  }
  // The first use of a language takes longer, its result may come after the one of the next code
  if (request === lastRequest) html.value = result
}

const handleSelectTab = (idx: number) => {
  if (idx !== activeIndex.value) html.value = ""
  activeIndex.value = idx
}

const handleToggleExpand = () => {
  expanded.value = !expanded.value
}

const handleCopy = async () => {
  try {
    await navigator.clipboard.writeText(activeCode.value)
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 1600)
  } catch {
    copied.value = false
  }
}

onMounted(() => {
  void highlight()
})

watch([activeCode, activeLang, highlightSet], () => {
  void highlight()
})
</script>

<template>
  <div
    class="border-border-200 bg-surface w-full min-w-0 overflow-hidden rounded-(--ui-card-radius) border"
  >
    <div
      v-if="props.filename || props.tabs.length > 0 || props.showCopy"
      class="border-border-200 bg-surface-50 flex min-h-(--ui-control-h-md) items-center justify-between gap-2 border-b px-3 py-1.5"
    >
      <div class="flex min-w-0 items-center gap-1 overflow-x-auto">
        <template v-if="props.tabs.length > 0">
          <button
            v-for="(tab, idx) in props.tabs"
            :key="tab.label"
            type="button"
            class="cursor-pointer rounded-(--ui-radius-sm) px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary focus-visible:outline-none"
            :class="
              idx === activeIndex
                ? 'bg-surface text-fg-900 shadow-1'
                : 'text-fg-500 hover:bg-surface-100 hover:text-fg'
            "
            @click="() => handleSelectTab(idx)"
          >
            {{ tab.label }}
          </button>
        </template>
        <span
          v-else-if="props.filename"
          class="text-fg-500 truncate font-mono text-xs"
        >
          {{ props.filename }}
        </span>
        <span
          v-else
          class="text-fg-500 font-mono text-[11px] uppercase"
        >
          {{ activeLang }}
        </span>
      </div>

      <tact-button
        v-if="props.showCopy"
        size="xs"
        color="neutral"
        variant="ghost"
        :icon="copied ? Check : Copy"
        :aria-label="copied ? (codeText?.copied ?? 'Copied') : (codeText?.copyCode ?? 'Copy code')"
        :title="copied ? (codeText?.copied ?? 'Copied') : (codeText?.copyCode ?? 'Copy code')"
        @click="handleCopy"
      />
    </div>

    <div
      class="relative overflow-hidden transition-[max-height] duration-(--ui-dur) ease-(--ui-ease)"
      :style="isCollapsed ? { maxHeight: props.collapsedHeight } : undefined"
    >
      <tact-scroll-block
        orientation="both"
        type="hover"
        :class="props.collapsible ? '' : 'max-h-96'"
      >
        <div
          v-if="html"
          class="tact-shiki py-3 font-mono text-xs leading-6"
          :class="{ 'tact-shiki-numbered': props.showLineNumbers }"
          v-html="html"
        />
        <pre
          v-else
          class="text-fg-700 w-max min-w-full py-3 font-mono text-xs leading-6"
        ><code><span
          v-for="(line, index) in plainLines"
          :key="index"
          class="tact-plain-line block px-4"
          :data-highlighted="highlightSet.has(index + 1) ? 'true' : undefined"
        ><span
          v-if="props.showLineNumbers"
          class="text-fg-500 me-4 inline-block w-6 text-end select-none tabular-nums"
          aria-hidden="true"
        >{{ index + 1 }}</span>{{ line }}</span></code></pre>
      </tact-scroll-block>

      <div
        v-if="isCollapsed"
        class="from-surface pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t to-transparent"
        aria-hidden="true"
      />
    </div>

    <div
      v-if="props.collapsible"
      class="border-border-100 bg-surface-50/70 flex justify-center border-t py-1.5"
    >
      <tact-button
        size="xs"
        color="neutral"
        variant="ghost"
        :prepend-icon="expanded ? ChevronUp : ChevronDown"
        @click="handleToggleExpand"
      >
        {{ expanded ? (codeText?.collapse ?? "Collapse") : (codeText?.expand ?? "Expand") }}
      </tact-button>
    </div>
  </div>
</template>

<style scoped>
.tact-shiki :deep(pre) {
  margin: 0;
  background: transparent !important;
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
}
.tact-shiki :deep(code) {
  display: block;
  width: max-content;
  min-width: 100%;
  counter-reset: shiki-line;
}
.tact-shiki :deep(.line) {
  display: block;
  min-height: 1.5rem;
  padding-inline: 1rem;
  border-inline-start: 2px solid transparent;
}
.tact-shiki :deep(.line[data-highlighted="true"]),
.tact-plain-line[data-highlighted="true"] {
  background: color-mix(in srgb, var(--ui-primary-50) 75%, transparent);
  border-inline-start: 2px solid var(--ui-primary);
}
.tact-shiki-numbered :deep(.line)::before {
  counter-increment: shiki-line;
  content: counter(shiki-line);
  display: inline-block;
  width: 1.75rem;
  margin-inline-end: 1rem;
  text-align: end;
  color: var(--ui-fg-500);
  user-select: none;
  font-variant-numeric: tabular-nums;
}
</style>

<style>
/* Like the tokens: a light part of a dark page is light as well. The colors are made for the background
   of GitHub. On the surfaces of the presets some are too pale, so their lightness has a limit. What gets
   darker also loses chroma, like with black mixed in, otherwise orange would turn into red. */
.tact-shiki .shiki span {
  color: light-dark(
    oklab(
      from var(--shiki-light) min(l, 0.46) calc(a * min(1, 0.46 / l)) calc(b * min(1, 0.46 / l))
    ),
    oklab(from var(--shiki-dark) max(l, 0.7) a b)
  );
}
</style>
