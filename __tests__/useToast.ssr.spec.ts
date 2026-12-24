// @vitest-environment node
import { expect, it, vi } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { createToast, useToast } from "../src/composables/useToast"

it("keeps server renders free of toast content and client timers", async () => {
  vi.useFakeTimers()
  try {
    const render = (message: string) => {
      const app = createSSRApp({
        setup() {
          const toast = useToast()
          toast.error(message, { timeout: 1000, showProgress: true })
          return () => h("div", toast.items.value.map((item) => item.message).join(","))
        }
      }).use(createToast())
      return renderToString(app)
    }

    await expect(render("First request")).resolves.toBe("<div></div>")
    await expect(render("Second request")).resolves.toBe("<div></div>")
    expect(vi.getTimerCount()).toBe(0)
  } finally {
    vi.useRealTimers()
  }
})
