import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactProvider } from "../src"
import {
  buildQrMatrix,
  computeIntegerPngScale,
  renderQrSvgString,
  renderQrToRgba,
  resolveEffectiveLevel,
  resolveQuietZone,
  TactQrCode
} from "../src/qr"
import { createJsQrDecoder, decodeImageDataWithJsQr } from "../src/qr/decoder"
import { TactQrScanner } from "../src/qr/scanner"

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe("tact-ui/qr", () => {
  it("renders TactQrCode and TactQrScanner deterministically during SSR", async () => {
    const render = (comp: object, props: Record<string, unknown>) =>
      renderToString(
        createSSRApp({
          render: () => h(TactProvider, null, { default: () => h(comp, props) })
        })
      )

    const qrHtml = await render(TactQrCode, { value: "https://tact.aganov.dev", size: 180 })
    expect(qrHtml).toContain("data-ui-qr")
    expect(qrHtml).toContain("<svg")
    expect(await render(TactQrCode, { value: "https://tact.aganov.dev", size: 180 })).toBe(qrHtml)

    const scannerHtml = await render(TactQrScanner, {})
    expect(scannerHtml).toContain("data-ui-qr-scanner")
    expect(await render(TactQrScanner, {})).toBe(scannerHtml)
  })

  it("round-trips ASCII, Unicode/Cyrillic, and logo-level QR codes via jsQR", () => {
    for (const payload of [
      "https://tact.aganov.dev/invite/42",
      "Билет №42 · Привет, TactUI!",
      "TICKET-2026-ALPHA-9981"
    ]) {
      const matrix = buildQrMatrix(payload, { level: "M", quietZone: 2 })
      expect(matrix.quietZone).toBe(4)
      const rgba = renderQrToRgba(matrix, 240)
      expect(rgba.width % matrix.size).toBe(0)
      expect(decodeImageDataWithJsQr(rgba)).toBe(payload)
    }

    const withLogo = buildQrMatrix("https://tact.aganov.dev", { level: "L", hasLogo: true })
    expect(withLogo.effectiveLevel).toBe("H")
    expect(resolveEffectiveLevel("L", true)).toBe("H")
    expect(resolveQuietZone(0)).toBe(4)
    expect(computeIntegerPngScale(200, 29)).toBe(7)

    const svg = renderQrSvgString(withLogo, { size: 220, logo: "data:image/png;base64,AA==" })
    expect(svg).toContain("<svg")
    expect(svg).toContain("<image")
  })

  it("emits overflow error when QR value exceeds maximum capacity", async () => {
    const onError = vi.fn()
    const wrapper = mount(TactProvider, {
      slots: {
        default: () =>
          h(TactQrCode, {
            value: "A".repeat(5000),
            onError
          })
      }
    })
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "overflow" }))
    wrapper.unmount()
  })

  it("handles permission denial and missing camera errors cleanly", async () => {
    const decoder = createJsQrDecoder()
    Object.defineProperty(window, "isSecureContext", { value: true, configurable: true })

    const deniedErr = new Error("Denied")
    deniedErr.name = "NotAllowedError"
    const getUserMedia = vi.fn().mockRejectedValueOnce(deniedErr)
    Object.defineProperty(navigator, "mediaDevices", {
      value: { getUserMedia, enumerateDevices: vi.fn().mockResolvedValue([]) },
      configurable: true
    })

    const onError = vi.fn()
    const onPermission = vi.fn()
    const wrapper = mount(TactProvider, {
      slots: {
        default: () =>
          h(TactQrScanner, {
            decoder,
            onError,
            onPermissionChange: onPermission
          })
      }
    })

    const startBtn = wrapper.findAll("button").find((b) => b.text().includes("Start camera"))
    await startBtn!.trigger("click")
    await new Promise((r) => setTimeout(r, 20))

    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "permission-denied" }))
    expect(onPermission).toHaveBeenCalledWith("denied")

    const notFoundErr = new Error("No device")
    notFoundErr.name = "NotFoundError"
    getUserMedia.mockRejectedValueOnce(notFoundErr)
    const retryBtn = wrapper.findAll("button").find((b) => b.text().includes("Retry"))
    await retryBtn!.trigger("click")
    await new Promise((r) => setTimeout(r, 20))
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "no-camera" }))
    wrapper.unmount()
  })

  it("stops all tracks on late getUserMedia resolution after unmount and on tab hide", async () => {
    const decoder = createJsQrDecoder()
    Object.defineProperty(window, "isSecureContext", { value: true, configurable: true })

    let resolveLate!: (stream: MediaStream) => void
    const latePromise = new Promise<MediaStream>((resolve) => {
      resolveLate = resolve
    })
    const stopLateTrack = vi.fn()
    const lateStream = {
      getTracks: () => [{ stop: stopLateTrack }],
      getVideoTracks: () => [{ stop: stopLateTrack }]
    } as unknown as MediaStream

    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockReturnValueOnce(latePromise),
        enumerateDevices: vi.fn().mockResolvedValue([])
      },
      configurable: true
    })

    const wrapper = mount(TactProvider, {
      slots: { default: () => h(TactQrScanner, { decoder }) }
    })
    const startBtn = wrapper.findAll("button").find((b) => b.text().includes("Start camera"))
    await startBtn!.trigger("click")
    // Unmount BEFORE getUserMedia resolves
    wrapper.unmount()
    resolveLate(lateStream)
    await new Promise((r) => setTimeout(r, 20))
    expect(stopLateTrack).toHaveBeenCalledTimes(1)

    // Tab visibilitychange stops active tracks
    const stopVisibleTrack = vi.fn()
    const activeStream = {
      getTracks: () => [{ stop: stopVisibleTrack }],
      getVideoTracks: () => [{ stop: stopVisibleTrack, getCapabilities: () => ({}) }]
    } as unknown as MediaStream
    if (typeof MediaStream !== "undefined") {
      Object.setPrototypeOf(activeStream, MediaStream.prototype)
    }

    Object.defineProperty(navigator, "mediaDevices", {
      value: {
        getUserMedia: vi.fn().mockResolvedValue(activeStream),
        enumerateDevices: vi.fn().mockResolvedValue([])
      },
      configurable: true
    })

    const w2 = mount(TactProvider, {
      slots: { default: () => h(TactQrScanner, { decoder }) }
    })
    const btn2 = w2.findAll("button").find((b) => b.text().includes("Start camera"))
    await btn2!.trigger("click")
    await new Promise((r) => setTimeout(r, 20))

    Object.defineProperty(document, "hidden", { value: true, configurable: true })
    document.dispatchEvent(new Event("visibilitychange"))
    expect(stopVisibleTrack).toHaveBeenCalledTimes(1)
    Object.defineProperty(document, "hidden", { value: false, configurable: true })
    w2.unmount()
  })
})
