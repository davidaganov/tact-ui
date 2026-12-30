export type CropperMediaSource = File | Blob | string | null

export type CropperAspectPreset = "free" | "1:1" | "16:9" | "4:3" | "3:2"

export type CropperShape = "rect" | "circle"

export type CropperOutputFormat = "image/png" | "image/jpeg" | "image/webp"

export interface CropperReadyPayload {
  naturalWidth: number
  naturalHeight: number
  orientation: number
}

export interface CropperResult {
  blob: Blob
  file: File
  width: number
  height: number
  mimeType: CropperOutputFormat
}

export type CropperErrorCode =
  "load-failed" | "cors" | "canvas-export" | "engine-unavailable" | "invalid-dimensions"

export interface CropperErrorPayload {
  code: CropperErrorCode
  message: string
  recoverable: boolean
}
