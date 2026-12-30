<script setup lang="ts">
import { computed, inject, onMounted, useId, type VNodeChild, watch } from "vue"
import { useEventListener } from "@vueuse/core"
import TactProse from "../components/ui/TactProse.vue"
import { createReader } from "./parser"
import { outline, renderBlock } from "./render"
import { replayBlocks } from "./replay"
import TactMarkdownNavigation from "./TactMarkdownNavigation.vue"
import type { MarkdownCode, MarkdownHeading, MarkdownLink, MarkdownPlugin } from "./types"

const props = withDefaults(
  defineProps<{
    size?: "sm" | "md"
    navigation?: "off" | "top" | "right"
    navigationLabel?: string
    navigationDepth?: number
    showCodeCopy?: boolean
    showCodeLanguage?: boolean

    source: string
    plugins?: readonly MarkdownPlugin[]
    headingPrefix?: string
    finished?: boolean
  }>(),
  {
    size: "sm",
    navigation: "off",
    navigationLabel: undefined,
    headingPrefix: undefined,
    plugins: undefined,
    navigationDepth: 6,
    showCodeCopy: true,
    showCodeLanguage: false
  }
)
const emit = defineEmits<{ headings: [items: MarkdownHeading[]] }>()
const slots = defineSlots<{
  code?: (block: MarkdownCode) => VNodeChild
  link?: (link: MarkdownLink) => VNodeChild
}>()

const uid = useId()
const prefix = computed(() => props.headingPrefix ?? "md-" + uid + "-")
const read = createReader()
const replay = inject(replayBlocks, undefined)
const blocks = computed(
  () =>
    replay?.value ??
    read(props.source ?? "", !!props.plugins?.some((p) => p.math), props.finished !== false)
)
const contents = computed(() => outline(blocks.value, prefix.value))

const currentHeading = () => {
  if (typeof window === "undefined") return
  const hash = window.location.hash
  const fragment = hash.startsWith("#/") ? hash.split("#")[2] : hash.slice(1)
  if (!fragment) return
  try {
    const id = decodeURIComponent(fragment)
    return contents.value.headings.find((item) => item.id === id)?.id
  } catch {
    return
  }
}
const scrollToSection = () => {
  const id = currentHeading()
  if (!id) return
  const target = document.getElementById(id)
  target?.scrollIntoView({ block: "start" })
  target?.focus({ preventScroll: true })
}
useEventListener("hashchange", scrollToSection)
onMounted(scrollToSection)
watch(
  () => contents.value.headings,
  (items, previous) => {
    const id = currentHeading()
    if (id && !previous.some((item) => item.id === id)) scrollToSection()
  },
  { flush: "post" }
)
const showNavigation = computed(
  () =>
    props.navigation !== "off" &&
    contents.value.headings.some((item) => item.depth <= props.navigationDepth)
)
watch(
  contents,
  ({ headings }, previous) => {
    if (JSON.stringify(headings) !== JSON.stringify(previous?.headings)) emit("headings", headings)
  },
  { immediate: true }
)
const followLocalLink = (event: MouseEvent) => {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  )
    return
  if (!(event.target instanceof Element) || !(event.currentTarget instanceof HTMLElement)) return
  const href = event.target.closest("a")?.getAttribute("href")
  if (!href?.startsWith("#")) return
  let id: string
  try {
    id = decodeURIComponent(href.slice(1))
  } catch {
    return
  }
  const target = document.getElementById(id)
  if (!target || !event.currentTarget.contains(target)) return
  event.preventDefault()
  target.scrollIntoView({ block: "start" })
  target.focus({ preventScroll: true })
}

const cache = new WeakMap<object, VNodeChild[]>()
const RenderContent = () =>
  blocks.value.map((block) => {
    const reusable =
      !slots.code &&
      !slots.link &&
      !props.plugins?.length &&
      block.tokens[0]?.type === "paragraph_open" &&
      !block.tokens.some((t) => t.children?.some((c) => c.type === "footnote_ref"))
    const previous = reusable && cache.get(block)
    if (previous) return previous
    const result = renderBlock(block, {
      prefix: prefix.value,
      anchors: contents.value.anchors,
      plugins: props.plugins,
      showCodeCopy: props.showCodeCopy,
      showCodeLanguage: props.showCodeLanguage,
      code: slots.code,
      link: slots.link
    })
    if (reusable) cache.set(block, result)
    return result
  })
</script>
<template>
  <div
    :class="
      showNavigation && props.navigation === 'right'
        ? 'grid min-w-0 gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,10rem)]'
        : 'min-w-0'
    "
  >
    <tact-markdown-navigation
      v-if="showNavigation"
      :class="props.navigation === 'right' ? 'md:col-start-2 md:row-start-1 self-start' : 'mb-4'"
      :headings="contents.headings"
      :depth="props.navigationDepth"
      :label="props.navigationLabel"
    />
    <tact-prose
      data-ui-markdown
      @click="followLocalLink"
      :size="props.size"
      :class="
        showNavigation && props.navigation === 'right' ? 'md:col-start-1 md:row-start-1' : undefined
      "
    >
      <render-content />
    </tact-prose>
  </div>
</template>
