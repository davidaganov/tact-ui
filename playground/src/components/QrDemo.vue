<script setup lang="ts">
import { computed, ref } from "vue"
import { TactButton } from "../../../src"
import { buildQrMatrix, renderQrToRgba, TactQrCode } from "../../../src/qr"
import { createJsQrDecoder } from "../../../src/qr/decoder"
import { type QrScanPayload, TactQrScanner } from "../../../src/qr/scanner"

const props = defineProps<{
  name: string
  options: Record<string, unknown>
}>()

const decoder = createJsQrDecoder()
const scannerRef = ref<InstanceType<typeof TactQrScanner> | null>(null)
const lastScanned = ref<string>("")

const qrBindings = computed(() => {
  const { value, ...rest } = props.options
  return {
    ...rest,
    value: typeof value === "string" ? value : "https://github.com/davidaganov/tact-ui"
  }
})

const scannerBindings = computed(() => ({
  ...props.options,
  decoder
}))

const handleScan = (payload: QrScanPayload) => {
  lastScanned.value = `${payload.value} (${payload.source})`
}

const handleScanSampleTicket = async () => {
  const matrix = buildQrMatrix("TICKET-2026-VIP-42", { level: "M", quietZone: 4 })
  const rgba = renderQrToRgba(matrix, 220)
  const canvas = document.createElement("canvas")
  canvas.width = rgba.width
  canvas.height = rgba.height
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  ctx.putImageData(new ImageData(new Uint8ClampedArray(rgba.data), rgba.width, rgba.height), 0, 0)
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"))
  if (!blob) return
  const file = new File([blob], "ticket.png", { type: "image/png" })
  await scannerRef.value?.decodeFile(file)
}
</script>

<template>
  <div class="w-full min-w-0">
    <div
      v-if="props.name === 'TactQrCode'"
      class="flex justify-center"
    >
      <tact-qr-code v-bind="qrBindings" />
    </div>

    <div
      v-else
      class="mx-auto flex w-full max-w-md flex-col gap-3"
    >
      <tact-qr-scanner
        ref="scannerRef"
        v-bind="scannerBindings"
        @scan="handleScan"
      />
      <div
        class="flex flex-wrap items-center justify-between gap-2 rounded-(--ui-radius) border border-border-200 bg-surface px-3 py-2 text-xs"
      >
        <span class="truncate text-fg-500">
          {{ lastScanned || "No QR code scanned yet" }}
        </span>
        <tact-button
          size="xs"
          variant="outline"
          @click="handleScanSampleTicket"
        >
          Scan test ticket
        </tact-button>
      </div>
    </div>
  </div>
</template>
