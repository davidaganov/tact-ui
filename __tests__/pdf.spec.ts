import { mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactProvider } from "../src"
import {
  clampCanvasScale,
  clampScale,
  computePageScale,
  computeVisiblePageWindow,
  normalizeRotation,
  prunePageCache,
  resolvePdfErrorCode,
  searchPagesText,
  TactPdfViewer
} from "../src/pdf"

describe("tact-ui/pdf", () => {
  it("renders a deterministic fixed-height shell during SSR without starting a worker", async () => {
    const render = () =>
      renderToString(
        createSSRApp({
          render: () =>
            h(TactProvider, null, {
              default: () => h(TactPdfViewer, { src: "/sample.pdf", height: 520 })
            })
        })
      )
    const html = await render()
    expect(html).toContain("data-ui-pdf")
    expect(html).toContain("height:520px")
    expect(await render()).toBe(html)
  })

  it("computes fit-width, fit-page, percent scale, and rotation", () => {
    expect(normalizeRotation(0)).toBe(0)
    expect(normalizeRotation(90)).toBe(90)
    expect(normalizeRotation(-90)).toBe(270)
    expect(normalizeRotation(450)).toBe(90)

    expect(clampScale(0.1)).toBe(0.25)
    expect(clampScale(8)).toBe(4)

    expect(
      computePageScale({
        mode: "fit-width",
        scale: 1,
        pageWidth: 600,
        pageHeight: 800,
        containerWidth: 932,
        containerHeight: 600
      })
    ).toBeCloseTo(1.5, 3)

    expect(
      computePageScale({
        mode: "fit-page",
        scale: 1,
        pageWidth: 600,
        pageHeight: 800,
        containerWidth: 1000,
        containerHeight: 432
      })
    ).toBeCloseTo(0.5, 3)

    expect(
      computePageScale({
        mode: "percent",
        scale: 1.25,
        pageWidth: 600,
        pageHeight: 800,
        containerWidth: 1000,
        containerHeight: 600
      })
    ).toBe(1.25)
  })

  it("clamps canvas render scale to maxCanvasPixels and manages bounded page cache", () => {
    const lowLimit = clampCanvasScale(1000, 1000, 2, 1_000_000)
    expect(lowLimit).toBeCloseTo(1, 3)

    const highLimit = clampCanvasScale(500, 500, 2, 4_000_000)
    expect(highLimit).toBe(2)

    expect(computeVisiblePageWindow(1, 200, 1)).toEqual([1, 2])
    expect(computeVisiblePageWindow(50, 200, 1)).toEqual([49, 50, 51])
    expect(computeVisiblePageWindow(200, 200, 1)).toEqual([199, 200])

    const cache = new Map<number, string>([
      [1, "a"],
      [2, "b"],
      [3, "c"],
      [4, "d"],
      [5, "e"]
    ])
    const evicted = prunePageCache(cache, new Set([4, 5]), 3)
    expect(evicted).toEqual([1, 2])
    expect([...cache.keys()]).toEqual([3, 4, 5])
  })

  it("searches page text case-insensitively including Cyrillic", () => {
    const texts = new Map<number, string>([
      [1, "TactUI PDF Viewer — обзор системы"],
      [2, "Вторая страница: Обзор и поиск по тексту"],
      [3, "No match here"]
    ])
    const matches = searchPagesText(texts, "ОБЗОР")
    expect(matches).toHaveLength(2)
    expect(matches[0]?.page).toBe(1)
    expect(matches[1]?.page).toBe(2)
    expect(searchPagesText(texts, "   ")).toEqual([])
  })

  it("classifies PDF error codes accurately", () => {
    const pwErr = new Error("Need password")
    pwErr.name = "PasswordException"
    expect(resolvePdfErrorCode(pwErr, true)).toBe("password")

    const invalidErr = new Error("Invalid PDF structure")
    invalidErr.name = "InvalidPDFException"
    expect(resolvePdfErrorCode(invalidErr, true)).toBe("invalid-pdf")

    expect(resolvePdfErrorCode(new Error("Blocked by CORS policy"), true)).toBe("cors")
    expect(resolvePdfErrorCode(new Error("Setting up fake worker failed"), false)).toBe(
      "missing-worker"
    )
    expect(resolvePdfErrorCode(new Error("Zero bytes"), true)).toBe("empty")
  })

  it("emits empty error when given an empty Uint8Array", async () => {
    const onError = vi.fn()
    const wrapper = mount(TactProvider, {
      slots: {
        default: () =>
          h(TactPdfViewer, {
            src: new Uint8Array(0),
            workerUrl: "/pdf.worker.min.mjs",
            onError
          })
      }
    })
    await new Promise((r) => setTimeout(r, 20))
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: "empty" }))
    wrapper.unmount()
  })
})
