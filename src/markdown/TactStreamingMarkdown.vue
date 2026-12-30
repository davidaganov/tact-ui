<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue"
import type { VNodeChild } from "vue"
import { useReplay } from "./replay"
import TactMarkdown from "./TactMarkdown.vue"
import type { MarkdownCode, MarkdownHeading, MarkdownLink, MarkdownPlugin } from "./types"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    size?: "sm" | "md"
    showCodeCopy?: boolean
    showCodeLanguage?: boolean

    replayMode?: "formatted" | "raw"
    replayStep?: "character" | "word" | "block"
    replaySpeed?: number
    source: string
    finished?: boolean
    headingPrefix?: string
    plugins?: readonly MarkdownPlugin[]
  }>(),
  {
    size: "sm",
    replayMode: "formatted",
    replayStep: "character",
    replaySpeed: 30,
    headingPrefix: undefined,
    plugins: undefined,
    showCodeCopy: true,
    showCodeLanguage: false
  }
)
const emit = defineEmits<{ headings: [items: MarkdownHeading[]]; replayEnd: [] }>()
defineSlots<{
  code?: (block: MarkdownCode) => VNodeChild
  link?: (link: MarkdownLink) => VNodeChild
}>()
const { raw, state, replay, pause, resume, finish } = useReplay(props, () => emit("replayEnd"))
defineExpose({ state, replay, pause, resume, finish })
const displayed = ref(props.source)
let frame: number | undefined
const cancel = () => {
  if (frame !== undefined) cancelAnimationFrame(frame)
  frame = undefined
}
const flush = () => {
  frame = undefined
  displayed.value = props.source
}
watch(
  () => [props.source, props.finished],
  () => {
    if (props.finished || typeof requestAnimationFrame === "undefined" || !props.source) {
      cancel()
      flush()
    } else if (frame === undefined) frame = requestAnimationFrame(flush)
  }
)
onBeforeUnmount(cancel)
</script>
<template>
  <tact-markdown
    v-bind="$attrs"
    navigation="off"
    :source="raw ?? displayed"
    :size="props.size"
    :show-code-copy="props.showCodeCopy"
    :show-code-language="props.showCodeLanguage"
    :finished="state === 'idle' && !!props.finished"
    :heading-prefix="props.headingPrefix"
    :plugins="props.plugins"
    @headings="emit('headings', $event)"
  >
    <template
      v-if="$slots.code"
      #code="block"
    >
      <slot
        name="code"
        v-bind="block"
      />
    </template>
    <template
      v-if="$slots.link"
      #link="link"
    >
      <slot
        name="link"
        v-bind="link"
      />
    </template>
  </tact-markdown>
</template>
