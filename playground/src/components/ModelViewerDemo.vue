<script setup lang="ts">
import { computed, onMounted, ref } from "vue"
import { type ModelCameraPreset, TactModelViewer } from "../../../src/3d"
import { createSampleGlbBlob } from "../modelSample"

const props = defineProps<{
  options: Record<string, unknown>
}>()

const sampleModel = ref<Blob | null>(null)

const presets: ModelCameraPreset[] = [
  { id: "front", label: "Front", orbit: "0deg 75deg 105%" },
  { id: "top", label: "Top", orbit: "0deg 15deg 105%" },
  { id: "side", label: "Side", orbit: "90deg 75deg 105%" }
]

const bindings = computed(() => {
  const { src, poster, cameraPresets, ...rest } = props.options
  return {
    ...rest,
    src: typeof src === "string" && src.trim() ? src : sampleModel.value,
    poster: typeof poster === "string" && poster.trim() ? poster : undefined,
    cameraPresets: Array.isArray(cameraPresets) ? cameraPresets : presets
  }
})

onMounted(() => {
  sampleModel.value = createSampleGlbBlob()
})
</script>

<template>
  <div class="w-full min-w-0">
    <tact-model-viewer v-bind="bindings" />
  </div>
</template>
