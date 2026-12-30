export type QrScanMode = "single" | "continuous"

export type QrPermissionState =
  "idle" | "requesting" | "granted" | "denied" | "unsupported" | "no-camera"

export interface QrCameraDevice {
  deviceId: string
  label: string
}

export interface QrScanPayload {
  value: string
  format: "qr_code"
  source: "camera" | "file"
}

export type QrScannerErrorCode =
  | "permission-denied"
  | "no-camera"
  | "unsupported"
  | "https-required"
  | "decode-failed"
  | "stream-error"

export interface QrScannerErrorPayload {
  code: QrScannerErrorCode
  message: string
  recoverable: boolean
}

export interface QrDecoderImageData {
  data: Uint8ClampedArray
  width: number
  height: number
}

export type QrFrameDecoder = (
  imageData: QrDecoderImageData
) => string | null | Promise<string | null>
