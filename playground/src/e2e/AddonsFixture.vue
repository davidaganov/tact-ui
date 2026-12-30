<script setup lang="ts">
import { TactDrawer } from "../../../src"
import { TactDiagram } from "../../../src/diagrams"
import { TactTour } from "../../../src/tour"
import { diagramSamples } from "../diagramSamples"
import "@xyflow/vue/base.css"
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"
import { onMounted, ref } from "vue"
import { TactModal, TactProvider, uiPresets } from "../../../src"
import { TactModelViewer } from "../../../src/3d"
import { TactCodeBlock } from "../../../src/code"
import { TactConfetti } from "../../../src/confetti"
import { TactScheduler } from "../../../src/dates-adv"
import { TactRichEditor } from "../../../src/editor"
import { type FlowEdge, type FlowNode, TactFlowCanvas } from "../../../src/flow"
import { type GanttTask, type GanttTaskChangePayload, TactGanttChart } from "../../../src/gantt"
import { TactKanbanBoard } from "../../../src/kanban"
import { TactStreamingMarkdown } from "../../../src/markdown"
import { TactAudioWaveform, TactVideoPlayer } from "../../../src/media"
import { type CropperResult, TactImageCropper } from "../../../src/media/cropper"
import { TactPdfViewer } from "../../../src/pdf"
import { TactQrCode } from "../../../src/qr"
import { createJsQrDecoder } from "../../../src/qr/decoder"
import { TactQrScanner } from "../../../src/qr/scanner"
import { TactDataGrid } from "../../../src/table"
import { approval } from "../flowSample"
import { releasePlanDependencies, releasePlanTasks } from "../ganttSample"
import { createSampleGlbBlob } from "../modelSample"
import { defaultSamplePdf } from "../pdfSample"

const diagramSource = ref(diagramSamples.Flowchart)
const diagramFence = ref("~~~mermaid\n" + diagramSamples.Sequence + "\n")
const tourOpen = ref(false)
const drawerSteps = [{ id: "end", title: "Bottom", target: "#tour-end" }]

// Scenarios for `e2e/addons.spec.ts`
const props = defineProps<{ scenario: string }>()

const large = props.scenario === "addon-flow-large"
const flowNodes = ref<FlowNode[]>(
  large
    ? Array.from({ length: 500 }, (_, i) => ({
        ...approval.palette[1],
        id: String(i),
        position: { x: (i % 25) * 200, y: Math.floor(i / 25) * 120 }
      }))
    : approval.nodes
)
const flowEdges = ref<FlowEdge[]>(
  large
    ? Array.from({ length: 1000 }, (_, i) => ({
        ...approval.edges[0],
        id: String(i),
        source: String(i % 500),
        target: String((i + (i < 500 ? 1 : 25)) % 500)
      }))
    : []
)
const changes = ref(0)
const rejectAll = ref(false)
const markdown = ref(
  "Stable selection\n\n" +
    "A growing paragraph with **bold** text. ".repeat(25).concat("\n\n").repeat(100)
)
const isOpen = ref(true)
const html = ref('<p>Stored text<img src="x" onerror="window.executed = true"></p>')
const columns = ref([
  {
    id: "todo",
    title: "To do",
    cards: ["One", "Two", "Three", "Four"].map((title) => ({ id: title, title }))
  },
  { id: "done", title: "Done", cards: [{ id: "Five", title: "Five" }] }
])
const events = ref([
  { id: "call", title: "Call", date: "2026-12-29", startHour: 9.5 },
  { id: "review", title: "Review", date: "2026-12-28", startHour: 10 }
])
const rows = Array.from({ length: 5 }, (_, i) => ({
  name: `Customer number ${i}`,
  city: ["Riga", "Oslo", "Bern"][i % 3],
  address: "A long address in the city centre",
  sum: (i * 37) % 100
}))
const gridColumns = ["name", "city", "address", "sum"].map((key) => ({
  accessorKey: key,
  header: key[0]!.toUpperCase() + key.slice(1)
}))
// A color of each kind, on plain and on marked lines
const code = [
  "// Shows a name",
  "const limit = 5",
  "export const Name = (props: { name: string }) => (",
  '  <b class="name">{props.name.replace(/\\s+/g, " ").slice(0, limit)}</b>',
  ")"
]

const mediaImageSrc = ref<string | null>(null)
const mediaAudioSrc = ref<string | null>(null)
const mediaCropResult = ref("idle")
const mediaAudioTime = ref(0)
const mediaPeaks = [0.2, 0.7, 0.5, 0.9, 0.4, 0.8, 0.3, 0.6, 0.95, 0.5, 0.25, 0.75]
const mediaChapters = [
  { id: "c1", title: "Intro", startTime: 0, endTime: 10 },
  { id: "c2", title: "Middle", startTime: 10 }
]
const pdfBytes = ref<Uint8Array>(defaultSamplePdf())
const pdfLoadedPages = ref(0)
const pdfPage = ref(1)
const pdfRotation = ref<0 | 90 | 180 | 270>(0)
const qrCodeRef = ref<InstanceType<typeof TactQrCode> | null>(null)
const qrScannerRef = ref<InstanceType<typeof TactQrScanner> | null>(null)
const qrDecoder = createJsQrDecoder()
const qrScanned = ref("none")
const ganttTasks = ref<GanttTask[]>(structuredClone(releasePlanTasks))
const ganttExpanded = ref<string[]>(["phase-design", "phase-build"])
const ganttRejected = ref(0)
const modelBlob = ref<Blob | null>(null)
const modelLoaded = ref(false)
const confettiRef = ref<InstanceType<typeof TactConfetti> | null>(null)
const confettiDone = ref(0)

const handleFireConfetti = async () => {
  await confettiRef.value?.fire({ count: 25, duration: 500 })
  confettiDone.value += 1
}

const handleGanttChange = ({ task }: GanttTaskChangePayload) => {
  ganttTasks.value = ganttTasks.value.map((t) => (t.id === task.id ? task : t))
}

const handleQrRoundTrip = async () => {
  const blob = await qrCodeRef.value?.toPngBlob()
  if (!blob) return
  const file = new File([blob], "ticket.png", { type: "image/png" })
  await qrScannerRef.value?.decodeFile(file)
}

const handleMediaConfirm = (result: CropperResult) => {
  mediaCropResult.value = `${result.width}x${result.height}:${result.mimeType}:${result.file.name}`
}

const handleMediaCancel = () => {
  mediaCropResult.value = "cancelled"
}

onMounted(() => {
  if (props.scenario === "addon-3d") {
    modelBlob.value = createSampleGlbBlob()
  }
  if (props.scenario !== "addon-media") return
  const canvas = document.createElement("canvas")
  canvas.width = 320
  canvas.height = 480
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.fillStyle = "#2563eb"
    ctx.fillRect(0, 0, 320, 480)
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(40, 40, 240, 400)
    mediaImageSrc.value = canvas.toDataURL("image/png")
  }
  const sampleRate = 8000
  const numSamples = sampleRate * 3
  const buf = new ArrayBuffer(44 + numSamples * 2)
  const view = new DataView(buf)
  const str = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i))
  }
  str(0, "RIFF")
  view.setUint32(4, 36 + numSamples * 2, true)
  str(8, "WAVE")
  str(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  str(36, "data")
  view.setUint32(40, numSamples * 2, true)
  const bytes = new Uint8Array(buf)
  let bin = ""
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i] ?? 0)
  mediaAudioSrc.value = `data:audio/wav;base64,${btoa(bin)}`
})
</script>

<template>
  <div class="p-4">
    <template v-if="props.scenario === 'addon-diagrams'">
      <textarea
        aria-label="Source"
        v-model="diagramSource"
        class="text-sm ios-field-text"
      />
      <button @click="diagramFence += '~~~'">Finish fence</button>
      <button @click="isOpen = !isOpen">Toggle</button>
      <div v-if="isOpen">
        <tact-provider scheme="light">
          <tact-diagram
            title="Workspace"
            :source="diagramSource"
          />
        </tact-provider>
        <tact-provider scheme="dark">
          <tact-diagram
            title="Secondary"
            :source="diagramSamples.Flowchart"
          />
        </tact-provider>
        <tact-streaming-markdown :source="diagramFence">
          <template #code="{ lang, code: block, closed }">
            <tact-diagram
              v-if="lang === 'mermaid' && closed"
              :source="block"
              title="Markdown"
            />
            <pre v-else>{{ block }}</pre>
          </template>
        </tact-streaming-markdown>
      </div>
    </template>
    <tact-drawer
      v-else-if="props.scenario === 'addon-tour'"
      v-model="isOpen"
      title="Tour drawer"
    >
      <button @click="tourOpen = true">Guide</button>
      <div class="h-[150vh]"></div>
      <button id="tour-end">End</button>
      <tact-tour
        v-model="tourOpen"
        tour-id="drawer"
        :steps="drawerSteps"
      />
    </tact-drawer>
    <template v-else-if="props.scenario.startsWith('addon-flow')">
      <tact-flow-canvas
        v-model:nodes="flowNodes"
        v-model:edges="flowEdges"
        :palette="approval.palette"
        :virtualize="large"
        :viewport="{ x: 80, y: 20, zoom: 1.25 }"
        :snap="10"
        :validate-connection="() => !rejectAll"
        @change="changes++"
      />
      <button
        type="button"
        @click="rejectAll = !rejectAll"
      >
        Toggle validation
      </button>
      <output data-testid="graph-counts">
        {{ flowNodes.length }} / {{ flowEdges.length }} / {{ changes }}
      </output>
      <tact-flow-canvas
        v-if="!large"
        :nodes="approval.nodes"
        :edges="approval.edges"
        label="Approval diagram"
        readonly
        :controls="false"
        fit-on-mount
      />
    </template>
    <template v-else-if="props.scenario === 'addon-markdown'">
      <button
        type="button"
        @click="markdown += 'x'"
      >
        Append
      </button>
      <tact-streaming-markdown :source="markdown" />
    </template>
    <tact-rich-editor
      v-else-if="props.scenario === 'addon-editor'"
      v-model="html"
    />
    <tact-modal
      v-else-if="props.scenario === 'addon-editor-modal'"
      v-model="isOpen"
      title="Edit the page"
    >
      <tact-rich-editor v-model="html" />
    </tact-modal>
    <template v-else-if="props.scenario === 'addon-kanban'">
      <tact-kanban-board v-model="columns" />
      <output data-testid="order">
        {{ columns.map(({ cards }) => cards.map(({ title }) => title).join(" ")).join(" | ") }}
      </output>
      <div class="h-[120vh]" />
    </template>
    <template v-else-if="props.scenario === 'addon-scheduler'">
      <tact-scheduler
        v-model:events="events"
        date="2026-12-28"
      />
      <output data-testid="call">{{ events[0]?.date }} {{ events[0]?.startHour }}</output>
    </template>
    <div
      v-else-if="props.scenario === 'addon-grid'"
      class="w-96"
    >
      <tact-data-grid
        :data="rows"
        :columns="gridColumns"
      />
    </div>
    <template v-else-if="props.scenario === 'addon-code'">
      <tact-provider
        v-for="(_, preset) in uiPresets"
        :key="preset"
        :preset="preset"
      >
        <tact-code-block
          :code="[...code, ...code].join('\n')"
          lang="tsx"
          :highlight-lines="code.map((_, index) => index + 1)"
        />
      </tact-provider>
    </template>
    <div
      v-else-if="props.scenario === 'addon-media'"
      data-ui-media-suite
      class="flex max-w-2xl flex-col gap-4"
    >
      <tact-image-cropper
        :src="mediaImageSrc"
        aspect-ratio="1:1"
        :output-width="256"
        :output-height="256"
        output-name="portrait"
        @confirm="handleMediaConfirm"
        @cancel="handleMediaCancel"
      />
      <output data-testid="media-crop-result">{{ mediaCropResult }}</output>
      <tact-audio-waveform
        v-model:current-time="mediaAudioTime"
        title="Voice memo"
        :src="mediaAudioSrc"
        :peaks="mediaPeaks"
        :duration="3"
      />
      <output data-testid="media-audio-time">{{ mediaAudioTime.toFixed(1) }}</output>
      <tact-video-player
        title="Clip"
        :chapters="mediaChapters"
      />
    </div>
    <div
      v-else-if="props.scenario === 'addon-pdf'"
      data-ui-pdf-suite
      class="flex max-w-3xl flex-col gap-3"
    >
      <tact-pdf-viewer
        v-model:page="pdfPage"
        v-model:rotation="pdfRotation"
        title="Test PDF"
        height="520px"
        :src="pdfBytes"
        :worker-url="pdfWorkerUrl"
        @loaded="({ numPages }) => (pdfLoadedPages = numPages)"
      />
      <output data-testid="pdf-state">
        {{ pdfLoadedPages }} / {{ pdfPage }} / {{ pdfRotation }}
      </output>
    </div>
    <div
      v-else-if="props.scenario === 'addon-qr'"
      data-ui-qr-suite
      class="flex max-w-md flex-col items-start gap-4"
    >
      <tact-qr-code
        ref="qrCodeRef"
        value="TACT-TICKET-2026-42"
        :size="196"
        show-download
      />
      <button
        type="button"
        @click="handleQrRoundTrip"
      >
        Decode exported PNG
      </button>
      <tact-qr-scanner
        ref="qrScannerRef"
        :decoder="qrDecoder"
        @scan="({ value }) => (qrScanned = value)"
      />
      <output data-testid="qr-scanned">{{ qrScanned }}</output>
    </div>
    <div
      v-else-if="props.scenario === 'addon-gantt'"
      data-ui-gantt-suite
      class="flex max-w-4xl flex-col gap-3"
    >
      <tact-gantt-chart
        v-model:expanded-ids="ganttExpanded"
        title="Release Gantt"
        today-date="2026-04-12"
        height="460px"
        :tasks="ganttTasks"
        :dependencies="releasePlanDependencies"
        @task-change="handleGanttChange"
        @reject="ganttRejected++"
      />
      <output data-testid="gantt-state">
        {{ ganttTasks.find((t) => t.id === "t-docs")?.start }} / {{ ganttRejected }}
      </output>
    </div>
    <div
      v-else-if="props.scenario === 'addon-3d'"
      data-ui-3d-suite
      class="flex max-w-xl flex-col gap-3"
    >
      <tact-model-viewer
        alt="Sample Prism"
        height="320px"
        :lazy="false"
        :src="modelBlob"
        :camera-presets="[
          { id: 'front', label: 'Front', orbit: '0deg 75deg 105%' },
          { id: 'top', label: 'Top', orbit: '0deg 15deg 105%' }
        ]"
        @load="modelLoaded = true"
      />
      <output data-testid="model-loaded">{{ modelLoaded ? "loaded" : "loading" }}</output>
    </div>
    <div
      v-else-if="props.scenario === 'addon-confetti'"
      data-ui-confetti-suite
      class="max-w-md"
    >
      <tact-confetti
        ref="confettiRef"
        class="rounded-(--ui-card-radius) border border-border-200 bg-surface p-6"
      >
        <button
          type="button"
          @click="handleFireConfetti"
        >
          Fire confetti
        </button>
        <output data-testid="confetti-done">{{ confettiDone }}</output>
      </tact-confetti>
    </div>
  </div>
</template>
