import { afterEach, describe, expect, it, vi } from "vitest"
import { initFocusModality } from "../src/lib/focusModality"

const layer = (parent: Element = document.body) => {
  const element = document.createElement("div")
  element.dataset.dismissableLayer = ""
  parent.append(element)
  return element
}
const place = (parent: Element = document.body) => {
  const element = document.createElement("div")
  parent.append(element)
  return element
}
/** Whether iOS would send a click for a tap on the element */
const becomesClickable = (element: Element, pointerType = "touch") => {
  const listen = vi.spyOn(element, "addEventListener")
  element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerType }))
  return listen.mock.calls.some(([type]) => type === "click")
}

describe("a tap outside", () => {
  initFocusModality()

  afterEach(() => {
    document.body.innerHTML = ""
  })

  it("arrives while a popup is open", () => {
    const page = place()
    expect(becomesClickable(page)).toBe(false)
    const popup = layer()
    expect(becomesClickable(page)).toBe(true)
    expect(becomesClickable(document.documentElement)).toBe(true)
    expect(becomesClickable(place(popup))).toBe(false)
  })

  it("arrives in a dialog under the popup", () => {
    const dialog = layer()
    const popup = layer()
    expect(becomesClickable(place(dialog))).toBe(true)
    expect(becomesClickable(popup)).toBe(false)
  })

  it("is left alone with a mouse", () => {
    const page = place()
    layer()
    expect(becomesClickable(page, "mouse")).toBe(false)
  })
})
