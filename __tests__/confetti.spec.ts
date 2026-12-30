import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactProvider } from "../src"
import {
  clampParticleCount,
  durationToTicks,
  normalizeConfettiOrigin,
  resolveProviderConfettiColors,
  TactConfetti,
  toHexColor
} from "../src/confetti"

afterEach(() => {
  vi.restoreAllMocks()
})

describe("tact-ui/confetti", () => {
  it("renders a decorative aria-hidden canvas deterministically during SSR", async () => {
    const render = () =>
      renderToString(
        createSSRApp({
          render: () =>
            h(TactProvider, null, {
              default: () => h(TactConfetti, null, { default: () => h("p", "Done") })
            })
        })
      )
    const html = await render()
    expect(html).toContain("data-ui-confetti")
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain("pointer-events-none")
    expect(await render()).toBe(html)
  })

  it("converts OKLCH and CSS colors to #rrggbb hex and clamps options", () => {
    expect(toHexColor("oklch(0.62 0.21 255)")).toMatch(/^#[0-9a-f]{6}$/)
    expect(toHexColor("rgb(37, 99, 235)")).toBe("#2563eb")
    expect(toHexColor("not-a-color")).toBeNull()

    expect(normalizeConfettiOrigin({ x: -1, y: 2 })).toEqual({ x: 0, y: 1 })
    expect(normalizeConfettiOrigin(undefined)).toEqual({ x: 0.5, y: 0.6 })
    expect(clampParticleCount(999, 200)).toBe(200)
    expect(clampParticleCount(0, 200)).toBe(1)
    expect(durationToTicks(2000)).toBe(120)
  })

  it("resolves distinct colors from two separate containers with different CSS tokens", () => {
    const elA = document.createElement("div")
    elA.style.setProperty("--ui-primary", "#2563eb")
    elA.style.setProperty("--ui-secondary", "#0d9488")
    const elB = document.createElement("div")
    elB.style.setProperty("--ui-primary", "#dc2626")
    elB.style.setProperty("--ui-secondary", "#f59e0b")
    document.body.append(elA, elB)

    const colorsA = resolveProviderConfettiColors(elA)
    const colorsB = resolveProviderConfettiColors(elB)
    expect(colorsA[0]).toBe("#2563eb")
    expect(colorsB[0]).toBe("#dc2626")
    elA.remove()
    elB.remove()
  })

  it("resolves immediately without animating when prefers-reduced-motion is enabled", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({
          matches: query.includes("prefers-reduced-motion"),
          media: query,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn()
        }) as unknown as MediaQueryList
    )

    let exposed: { fire: () => Promise<void>; reset: () => void } | null = null
    const wrapper = mount(TactProvider, {
      slots: {
        default: () =>
          h(TactConfetti, {
            ref: (inst: unknown) => {
              exposed = inst as { fire: () => Promise<void>; reset: () => void } | null
            }
          })
      }
    })

    // 50 rapid calls under reduced motion resolve immediately
    await Promise.all(Array.from({ length: 50 }, () => exposed!.fire()))
    exposed!.reset()
    wrapper.unmount()
  })
})
