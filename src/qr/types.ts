export type QrErrorCorrectionLevel = "L" | "M" | "Q" | "H"

export type QrRenderMode = "svg" | "canvas"

export interface QrMatrix {
  size: number
  quietZone: number
  effectiveLevel: QrErrorCorrectionLevel
  data: boolean[][]
}

export interface QrReadyPayload {
  size: number
  moduleCount: number
  effectiveLevel: QrErrorCorrectionLevel
}

export type QrErrorCode = "empty" | "overflow" | "encode"

export interface QrErrorPayload {
  code: QrErrorCode
  message: string
}
