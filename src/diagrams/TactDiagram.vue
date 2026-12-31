<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from "vue"
import TactDialog from "../components/ui/TactDialog.vue"
import { useUiKitConfig } from "../composables/useUiKitConfig"
import DiagramView from "./DiagramView.vue"
import { colors, type DiagramResult, exportDiagram, renderDiagram } from "./render"

const props = withDefaults(
  defineProps<{
    source: string
    title?: string
    description?: string
    zoomable?: boolean
    exportable?: boolean
    expandable?: boolean
    height?: string
    filename?: string
    pngScale?: number
  }>(),
  {
    title: undefined,
    description: undefined,
    zoomable: true,
    exportable: true,
    expandable: true,
    height: "20rem",
    filename: "diagram",
    pngScale: 2
  }
)
const emit = defineEmits<{ rendered: [result: DiagramResult]; error: [error: Error] }>()
const root = useTemplateRef<HTMLElement>("root")
const { locale } = useUiKitConfig()
const ru = computed(() => locale.value.code.startsWith("ru"))
const title = computed(() => props.title || (ru.value ? "Диаграмма" : "Diagram"))
const result = shallowRef<DiagramResult>()
const error = ref(""),
  url = ref(""),
  expanded = ref(false),
  palette = ref("")
const view = computed(() => ({
  title: title.value,
  description: props.description,
  url: url.value,
  zoomable: props.zoomable,
  expandable: props.expandable,
  exportable: props.exportable,
  height: props.height,
  ru: ru.value
}))
let observer: MutationObserver | undefined
function update() {
  if (root.value) palette.value = colors(root.value).join(",")
}
onMounted(() => {
  observer = new MutationObserver(update)
  for (let el: HTMLElement | null = root.value; el; el = el.parentElement)
    observer.observe(el, {
      attributes: true,
      attributeFilter: ["style", "class", "data-theme", "data-scheme"]
    })
  update()
})
function clear() {
  if (url.value) URL.revokeObjectURL(url.value)
  url.value = ""
  result.value = undefined
}
onBeforeUnmount(() => {
  observer?.disconnect()
  clear()
})
watch([() => props.source, palette], async ([source, theme], _, cleanup) => {
  if (!theme) return
  const controller = new AbortController()
  cleanup(() => controller.abort())
  error.value = ""
  clear()
  if (!source.trim()) {
    expanded.value = false
    return
  }
  try {
    const rendered = await renderDiagram(source, theme.split(","), controller.signal)
    if (controller.signal.aborted) return
    result.value = rendered
    url.value = URL.createObjectURL(
      new Blob([rendered.svg], { type: "image/svg+xml;charset=utf-8" })
    )
    emit("rendered", rendered)
  } catch (e) {
    if (controller.signal.aborted) return
    expanded.value = false
    const problem = e instanceof Error ? e : new Error(String(e))
    error.value = problem.message
    emit("error", problem)
  }
})
async function exportFile(format: "svg" | "png") {
  if (!result.value) throw new Error("Diagram is not ready")
  return exportDiagram(result.value, format, props.pngScale)
}
async function download(format: "svg" | "png") {
  try {
    const link = document.createElement("a")
    link.href = URL.createObjectURL(await exportFile(format))
    link.download = props.filename + "." + format
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  } catch (e) {
    emit("error", e instanceof Error ? e : new Error(String(e)))
  }
}
defineExpose({ exportFile })
</script>
<template>
  <figure
    ref="root"
    data-diagram
    class="min-w-0 w-full"
  >
    <div
      v-if="error"
      role="alert"
      class="rounded-(--ui-card-radius) bg-surface-100 p-4 text-sm"
    >
      <slot
        name="error"
        :message="error"
        :source="source"
      >
        <p class="whitespace-pre-wrap break-words text-danger-ink">{{ error }}</p>
        <pre class="mt-3 overflow-auto text-fg">{{ source }}</pre>
      </slot>
    </div>
    <template v-else-if="url">
      <diagram-view
        v-bind="view"
        :expanded="false"
        @expand="expanded = true"
        @save="download"
      />
      <tact-dialog
        v-model="expanded"
        :sr-title="title"
        :sr-description="description || title"
        max-width="max-w-6xl"
      >
        <diagram-view
          v-bind="view"
          expanded
          @expand="expanded = false"
          @save="download"
        />
      </tact-dialog>
    </template>
    <pre
      v-else
      class="overflow-auto text-sm"
      :aria-busy="Boolean(source.trim())"
    ><slot name="loading">{{source}}</slot></pre>
    <figcaption
      v-if="description"
      class="mt-2 text-sm text-fg-700"
    >
      {{ description }}
    </figcaption>
  </figure>
</template>
