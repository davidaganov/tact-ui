export type AudioMediaSource = File | Blob | string | null

export interface AudioTimePayload {
  currentTime: number
  duration: number
  progress: number
}

export interface AudioReadyPayload {
  duration: number
  peaks: number[]
}

export type AudioErrorCode =
  | "aborted"
  | "network"
  | "decode"
  | "unsupported-codec"
  | "autoplay-blocked"
  | "decode-limit"
  | "unknown"

export interface AudioErrorPayload {
  code: AudioErrorCode
  message: string
  recoverable: boolean
}
