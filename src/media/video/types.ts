export type VideoMediaSource = File | Blob | string | null

export interface VideoSubtitleTrack {
  src: string
  label: string
  srclang: string
  kind?: "subtitles" | "captions" | "descriptions"
  default?: boolean
}

export interface VideoChapter {
  id: string
  title: string
  startTime: number
  endTime?: number
}

export interface VideoTimePayload {
  currentTime: number
  duration: number
  progress: number
}

export interface VideoReadyPayload {
  duration: number
  videoWidth: number
  videoHeight: number
}

export type VideoErrorCode =
  "aborted" | "network" | "decode" | "unsupported-codec" | "autoplay-blocked" | "unknown"

export interface VideoErrorPayload {
  code: VideoErrorCode
  message: string
  recoverable: boolean
}
