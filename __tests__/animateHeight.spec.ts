import { afterEach, expect, it, vi } from "vitest"
import { animateCapturedHeights } from "../src/lib/animateHeight"

class FakeAnimation extends EventTarget {
  cancel() {
    // Like in a browser, the event comes later
    queueMicrotask(() => this.dispatchEvent(new Event("cancel")))
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

it("gives an element its overflow back after several animations in a row", async () => {
  const animations: FakeAnimation[] = []
  const element = document.createElement("div")
  element.style.overflow = "visible"
  element.animate = () => {
    animations.push(new FakeAnimation())
    return animations.at(-1) as unknown as Animation
  }
  vi.spyOn(element, "getBoundingClientRect").mockReturnValue({ height: 100 } as DOMRect)

  animateCapturedHeights(new Map([[element, 40]]))
  expect(element.style.overflow).toBe("hidden")
  vi.spyOn(element, "getBoundingClientRect")
    .mockReturnValueOnce({ height: 60 } as DOMRect)
    .mockReturnValue({ height: 160 } as DOMRect)
  animateCapturedHeights(new Map([[element, 100]]))
  await Promise.resolve()
  expect(animations).toHaveLength(2)
  expect(element.style.overflow).toBe("hidden")

  animations[1]!.dispatchEvent(new Event("finish"))
  expect(element.style.overflow).toBe("visible")
})
