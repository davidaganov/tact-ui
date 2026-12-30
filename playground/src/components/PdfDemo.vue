<script setup lang="ts">
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { computed, ref } from "vue"
import { type PdfSource, TactPdfViewer } from "../../../src/pdf"
import { defaultSamplePdf } from "../pdfSample"

const props = defineProps<{
  options: Record<string, unknown>
}>()

const sampleBytes = ref<Uint8Array>(defaultSamplePdf())

const bindings = computed(() => {
  const { src, workerUrl, ...rest } = props.options
  const resolvedSrc: PdfSource = typeof src === "string" && src.trim() ? src : sampleBytes.value
  return {
    ...rest,
    src: resolvedSrc,
    workerUrl: typeof workerUrl === "string" && workerUrl.trim() ? workerUrl : pdfWorkerUrl
  }
})
</script>

<template>
  <div class="w-full min-w-0">
    <tact-pdf-viewer v-bind="bindings" />
  </div>
</template>
