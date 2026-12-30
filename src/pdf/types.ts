export type PdfSource = string | Uint8Array | ArrayBuffer | Blob | null

export type PdfZoomMode = "fit-width" | "fit-page" | "percent"

export type PdfRotation = 0 | 90 | 180 | 270

export interface PdfLoadedPayload {
  numPages: number
  title: string | null
  fingerprint: string
}

export interface PdfPasswordPayload {
  reason: "need-password" | "incorrect-password"
  submit: (password: string) => void
}

export type PdfErrorCode =
  | "missing-worker"
  | "invalid-pdf"
  | "empty"
  | "cors"
  | "password"
  | "network"
  | "engine-unavailable"
  | "unknown"

export interface PdfErrorPayload {
  code: PdfErrorCode
  message: string
  recoverable: boolean
}

export interface PdfSearchMatch {
  page: number
  index: number
  length: number
}

export interface PdfSearchResultsPayload {
  query: string
  total: number
  currentIndex: number
  matches: PdfSearchMatch[]
}
