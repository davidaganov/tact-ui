import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactProvider } from "../src"
import { TactAudioWaveform as MediaAudio, TactVideoPlayer as MediaVideo } from "../src/media"
import {
  extractPeaksFromChannelData,
  formatAudioTime,
  normalizePeaks,
  pointerPositionToTime,
  TactAudioWaveform
} from "../src/media/audio"
import { decodeAudioPeaks } from "../src/media/audio/waveform"
import {
  clampOutputDimensions,
  parseAspectRatio,
  readExifOrientation,
  TactImageCropper
} from "../src/media/cropper"
import { buildOutputFile } from "../src/media/cropper/utils"
import { findActiveChapter, formatVideoTime, TactVideoPlayer } from "../src/media/video"
import { resolveVideoErrorCode } from "../src/media/video/utils"

const buildJpegWithExifOrientation = (orientation: number, littleEndian = false): ArrayBuffer => {
  const bytes = new Uint8Array(36)
  const view = new DataView(bytes.buffer)
  // SOI + APP1 marker + length
  view.setUint16(0, 0xffd8, false)
  view.setUint16(2, 0xffe1, false)
  view.setUint16(4, 30, false)
  // "Exif\0\0"
  view.setUint32(6, 0x45786966, false)
  view.setUint16(10, 0x0000, false)
  // TIFF header at offset 12
  view.setUint16(12, littleEndian ? 0x4949 : 0x4d4d, false)
  view.setUint16(14, 0x002a, littleEndian)
  view.setUint32(16, 8, littleEndian)
  // IFD0 at offset 20: 1 entry
  view.setUint16(20, 1, littleEndian)
  view.setUint16(22, 0x0112, littleEndian)
  view.setUint16(24, 3, littleEndian)
  view.setUint32(26, 1, littleEndian)
  view.setUint16(30, orientation, littleEndian)
  return bytes.buffer
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe("tact-ui/media", () => {
  it("re-exports native players from media shell without cropper", () => {
    expect(MediaVideo).toBe(TactVideoPlayer)
    expect(MediaAudio).toBe(TactAudioWaveform)
  })

  it("renders all three media components deterministically during SSR", async () => {
    const render = (component: object, props: Record<string, unknown>) =>
      renderToString(
        createSSRApp({
          render: () => h(TactProvider, null, { default: () => h(component, props) })
        })
      )

    const videoHtml = await render(TactVideoPlayer, { src: "https://example.com/demo.mp4" })
    expect(videoHtml).toContain("<video")
    expect(await render(TactVideoPlayer, { src: "https://example.com/demo.mp4" })).toBe(videoHtml)

    const audioHtml = await render(TactAudioWaveform, {
      src: "https://example.com/voice.mp3",
      peaks: [0.2, 0.8, 0.5, 1]
    })
    expect(audioHtml).toContain('role="slider"')
    expect(
      await render(TactAudioWaveform, {
        src: "https://example.com/voice.mp3",
        peaks: [0.2, 0.8, 0.5, 1]
      })
    ).toBe(audioHtml)

    const cropperHtml = await render(TactImageCropper, { src: "https://example.com/photo.jpg" })
    expect(cropperHtml).toContain('role="region"')
    expect(await render(TactImageCropper, { src: "https://example.com/photo.jpg" })).toBe(
      cropperHtml
    )
  })

  it("revokes owned object URLs for File/Blob and leaves external string URLs untouched", async () => {
    const createSpy = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:owned-1")
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {})

    const file = new File(["audio"], "note.mp3", { type: "audio/mpeg" })
    const wrapper = mount(TactProvider, {
      slots: {
        default: () => h(TactAudioWaveform, { src: file, peaks: [0.4, 0.9] })
      }
    })
    expect(createSpy).toHaveBeenCalledTimes(1)
    expect(revokeSpy).not.toHaveBeenCalled()
    wrapper.unmount()
    expect(revokeSpy).toHaveBeenCalledWith("blob:owned-1")

    revokeSpy.mockClear()
    const externalWrapper = mount(TactProvider, {
      slots: {
        default: () => h(TactVideoPlayer, { src: "blob:external-host-url" })
      }
    })
    externalWrapper.unmount()
    expect(revokeSpy).not.toHaveBeenCalled()
  })

  it("does not instantiate AudioContext on mount when decodeOnLoad is false or peaks are provided", () => {
    const audioCtxSpy = vi.fn()
    vi.stubGlobal("AudioContext", audioCtxSpy)

    const w1 = mount(TactProvider, {
      slots: {
        default: () => h(TactAudioWaveform, { src: "https://example.com/a.mp3" })
      }
    })
    const w2 = mount(TactProvider, {
      slots: {
        default: () =>
          h(TactAudioWaveform, {
            src: "https://example.com/b.mp3",
            peaks: [0.1, 0.5, 0.9],
            decodeOnLoad: true
          })
      }
    })

    expect(audioCtxSpy).not.toHaveBeenCalled()
    w1.unmount()
    w2.unmount()
    vi.unstubAllGlobals()
  })

  it("closes AudioContext on both success and failure and enforces maxDecodeBytes", async () => {
    const closeSpy = vi.fn().mockResolvedValue(undefined)
    const decodeSpy = vi.fn().mockResolvedValue({
      duration: 4.5,
      getChannelData: () => new Float32Array([0.1, -0.5, 0.9, -0.2])
    })

    class FakeAudioContext {
      state = "running"
      decodeAudioData = decodeSpy
      close = closeSpy
    }
    vi.stubGlobal("AudioContext", FakeAudioContext)

    const blob = new Blob([new Uint8Array(64)], { type: "audio/wav" })
    const ok = await decodeAudioPeaks(blob, {
      barCount: 4,
      maxDecodeBytes: 1024,
      maxDecodeDuration: 60
    })
    expect(ok.duration).toBe(4.5)
    expect(ok.peaks).toHaveLength(4)
    expect(closeSpy).toHaveBeenCalledTimes(1)

    // Exceeding maxDecodeBytes rejects before constructing AudioContext
    closeSpy.mockClear()
    await expect(
      decodeAudioPeaks(blob, { barCount: 4, maxDecodeBytes: 16, maxDecodeDuration: 60 })
    ).rejects.toThrow("DECODE_LIMIT_BYTES")
    expect(closeSpy).not.toHaveBeenCalled()

    // Failing decode still closes AudioContext
    decodeSpy.mockRejectedValueOnce(new Error("corrupt"))
    await expect(
      decodeAudioPeaks(blob, { barCount: 4, maxDecodeBytes: 1024, maxDecodeDuration: 60 })
    ).rejects.toThrow("corrupt")
    expect(closeSpy).toHaveBeenCalledTimes(1)

    // Aborted signal rejects immediately
    const controller = new AbortController()
    controller.abort()
    await expect(
      decodeAudioPeaks(blob, {
        barCount: 4,
        maxDecodeBytes: 1024,
        maxDecodeDuration: 60,
        signal: controller.signal
      })
    ).rejects.toThrow("Aborted")

    vi.unstubAllGlobals()
  })

  it("computes waveform peaks, pointer seeking, and time formatting accurately", () => {
    expect(normalizePeaks([0, 0.5, 1, 0.25], 4)).toEqual([0.08, 0.5, 1, 0.25])
    expect(
      extractPeaksFromChannelData(new Float32Array([0.1, -0.2, 0.3, -0.8, 0.4, -0.2, 0.1, -0.4]), 4)
    ).toEqual([0.25, 1, 0.5, 0.5])
    expect(pointerPositionToTime(150, 100, 200, 60)).toBeCloseTo(15, 5)
    expect(pointerPositionToTime(50, 100, 200, 60)).toBe(0)
    expect(pointerPositionToTime(400, 100, 200, 60)).toBe(60)
    expect(formatAudioTime(125)).toBe("2:05")
    expect(formatAudioTime(-5)).toBe("0:00")
  })

  it("parses cropper aspect ratios, clamps output dimensions, reads EXIF orientation, and builds Files", () => {
    expect(Number.isNaN(parseAspectRatio("free"))).toBe(true)
    expect(parseAspectRatio("1:1")).toBe(1)
    expect(parseAspectRatio("16:9")).toBeCloseTo(16 / 9, 5)
    expect(parseAspectRatio(2.5)).toBe(2.5)

    expect(clampOutputDimensions(800, 600, 1000, 1000)).toEqual({ width: 800, height: 600 })
    expect(clampOutputDimensions(4000, 2000, 2000, 2000)).toEqual({ width: 2000, height: 1000 })
    expect(clampOutputDimensions(2000, 4000, 1000, 1000)).toEqual({ width: 500, height: 1000 })

    expect(readExifOrientation(buildJpegWithExifOrientation(6, false))).toBe(6)
    expect(readExifOrientation(buildJpegWithExifOrientation(3, true))).toBe(3)
    expect(readExifOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47]).buffer)).toBe(1)

    const out = buildOutputFile(new Blob(["img"]), "avatar.png", "image/webp")
    expect(out.name).toBe("avatar.webp")
    expect(out.type).toBe("image/webp")
  })

  it("resolves video time, chapters, and MediaError codes", () => {
    expect(formatVideoTime(3661)).toBe("1:01:01")
    expect(formatVideoTime(65)).toBe("1:05")
    expect(formatVideoTime(Number.NaN)).toBe("0:00")

    const chapters = [
      { id: "intro", title: "Intro", startTime: 0, endTime: 10 },
      { id: "demo", title: "Demo", startTime: 10, endTime: 40 }
    ]
    expect(findActiveChapter(chapters, 4)?.id).toBe("intro")
    expect(findActiveChapter(chapters, 25)?.id).toBe("demo")
    expect(findActiveChapter(chapters, 50)).toBeNull()

    expect(resolveVideoErrorCode({ code: 4 } as MediaError)).toBe("unsupported-codec")
    expect(resolveVideoErrorCode({ code: 2 } as MediaError)).toBe("network")
    expect(resolveVideoErrorCode(null)).toBe("unknown")
  })

  it("emits cancel from TactImageCropper without emitting confirm", async () => {
    const onCancel = vi.fn()
    const onConfirm = vi.fn()
    const wrapper = mount(TactProvider, {
      slots: {
        default: () =>
          h(TactImageCropper, {
            src: null,
            onCancel,
            onConfirm
          })
      }
    })
    const cancelBtn = wrapper.findAll("button").find((btn) => btn.text().includes("Cancel"))
    expect(cancelBtn).toBeDefined()
    await cancelBtn!.trigger("click")
    expect(onCancel).toHaveBeenCalledTimes(1)
    expect(onConfirm).not.toHaveBeenCalled()
    wrapper.unmount()
  })
})
