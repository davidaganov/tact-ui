import { afterEach, describe, expect, it } from "vitest"
import { effectScope, nextTick, ref } from "vue"
import { useDocumentScrollLock } from "../src"

describe("useDocumentScrollLock", () => {
  const { documentElement: root, head } = document

  afterEach(() => {
    head.innerHTML = ""
  })

  const addStyles = (css: string) => {
    const style = document.createElement("style")
    style.textContent = css
    head.append(style)
  }

  it("locks the page on <html> and asks to drop the lock of Reka UI on <body>", async () => {
    const isLocked = ref(false)
    const scope = effectScope()
    scope.run(() => useDocumentScrollLock(isLocked))

    isLocked.value = true
    await nextTick()
    expect(root.style.overflow).toBe("hidden")
    expect(root.hasAttribute("data-ui-scroll-lock")).toBe(true)

    isLocked.value = false
    await nextTick()
    expect(root.style.overflow).toBe("")
    expect(root.hasAttribute("data-ui-scroll-lock")).toBe(false)
    scope.stop()
  })

  it("keeps the lock on <body> when the page scrolls inside it", () => {
    addStyles("html { overflow-y: hidden } body { overflow-y: auto }")
    const scope = effectScope()
    scope.run(() => useDocumentScrollLock(ref(true)))

    expect(root.style.overflow).toBe("hidden")
    expect(root.hasAttribute("data-ui-scroll-lock")).toBe(false)
    scope.stop()
    expect(root.style.overflow).toBe("")
  })
})
