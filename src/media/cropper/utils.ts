import { onBeforeUnmount, ref, type Ref, watch } from "vue"
import type { CropperAspectPreset, CropperMediaSource, CropperOutputFormat } from "./types"

const ASPECT_MAP: Record<CropperAspectPreset, number> = {
  free: Number.NaN,
  "1:1": 1,
  "16:9": 16 / 9,
  "4:3": 4 / 3,
  "3:2": 3 / 2
}

const MIME_EXTENSIONS: Record<CropperOutputFormat, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp"
}

export const parseAspectRatio = (ratio: CropperAspectPreset | number | undefined): number => {
  if (ratio === undefined || ratio === "free") return Number.NaN
  if (typeof ratio === "number") return ratio > 0 && Number.isFinite(ratio) ? ratio : Number.NaN
  return ASPECT_MAP[ratio] ?? Number.NaN
}

export const clampOutputDimensions = (
  width: number,
  height: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } => {
  const safeW = Math.max(1, Math.round(width))
  const safeH = Math.max(1, Math.round(height))
  const limitW = Math.max(1, Math.round(maxWidth))
  const limitH = Math.max(1, Math.round(maxHeight))

  if (safeW <= limitW && safeH <= limitH) return { width: safeW, height: safeH }
  const ratio = Math.min(limitW / safeW, limitH / safeH)
  return {
    width: Math.max(1, Math.round(safeW * ratio)),
    height: Math.max(1, Math.round(safeH * ratio))
  }
}

export const readExifOrientation = (buffer: ArrayBuffer): number => {
  const view = new DataView(buffer)
  if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) return 1

  let offset = 2
  while (offset + 4 <= view.byteLength) {
    const marker = view.getUint16(offset, false)
    offset += 2
    if (marker === 0xffe1) {
      if (offset + 8 > view.byteLength) return 1
      if (view.getUint32(offset + 2, false) !== 0x45786966) return 1
      const tiffStart = offset + 8
      if (tiffStart + 8 > view.byteLength) return 1
      const littleEndian = view.getUint16(tiffStart, false) === 0x4949
      const firstIfdOffset = view.getUint32(tiffStart + 4, littleEndian)
      const dirStart = tiffStart + firstIfdOffset
      if (dirStart + 2 > view.byteLength) return 1
      const entries = view.getUint16(dirStart, littleEndian)
      for (let i = 0; i < entries; i++) {
        const entryOffset = dirStart + 2 + i * 12
        if (entryOffset + 12 > view.byteLength) break
        if (view.getUint16(entryOffset, littleEndian) === 0x0112) {
          const orientation = view.getUint16(entryOffset + 8, littleEndian)
          return orientation >= 1 && orientation <= 8 ? orientation : 1
        }
      }
      return 1
    }
    if ((marker & 0xff00) !== 0xff00) break
    const length = view.getUint16(offset, false)
    if (length < 2) break
    offset += length
  }
  return 1
}

export const canvasToBlob = (
  canvas: HTMLCanvasElement,
  mimeType: CropperOutputFormat,
  quality: number
): Promise<Blob> =>
  new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob)
          else reject(new Error("Canvas export returned null"))
        },
        mimeType,
        quality
      )
    } catch (error) {
      reject(error)
    }
  })

export const buildOutputFile = (
  blob: Blob,
  baseName: string,
  mimeType: CropperOutputFormat
): File => {
  const ext = MIME_EXTENSIONS[mimeType] ?? "png"
  const cleanName = baseName.replace(/\.[^.]+$/, "") || "cropped-image"
  return new File([blob], `${cleanName}.${ext}`, { type: mimeType })
}

export const useCropperObjectUrl = (source: Ref<CropperMediaSource>) => {
  const resolvedUrl = ref<string | null>(null)
  let ownedObjectUrl: string | null = null

  const revokeOwned = () => {
    if (ownedObjectUrl && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(ownedObjectUrl)
    }
    ownedObjectUrl = null
  }

  watch(
    source,
    (value) => {
      revokeOwned()
      if (!value) {
        resolvedUrl.value = null
        return
      }
      if (typeof value === "string") {
        resolvedUrl.value = value
        return
      }
      if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
        ownedObjectUrl = URL.createObjectURL(value)
        resolvedUrl.value = ownedObjectUrl
      } else {
        resolvedUrl.value = null
      }
    },
    { immediate: true }
  )

  onBeforeUnmount(revokeOwned)

  return { resolvedUrl, revokeOwned }
}
