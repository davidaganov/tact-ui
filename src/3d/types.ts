export type ModelSource = string | Blob | File | null

export interface ModelCameraPreset {
  id: string
  label: string
  orbit: string
  target?: string
  fieldOfView?: string
}

export interface ModelProgressPayload {
  totalProgress: number
}

export type ModelErrorCode = "webgl-unavailable" | "load-failed" | "cors" | "engine-unavailable"

export interface ModelErrorPayload {
  code: ModelErrorCode
  message: string
  recoverable: boolean
}
