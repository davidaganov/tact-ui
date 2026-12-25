import { mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createSSRApp, defineComponent, h, nextTick } from "vue"
import { useTheme, type UseThemeOptions } from "../src"

describe("useTheme", () => {
  const STORAGE_KEY = "pure-ui:theme"
  const use = (options?: UseThemeOptions) => {
    let api!: ReturnType<typeof useTheme>
    const wrapper = mount(
      defineComponent({
        setup() {
          api = useTheme(options)
          return () => null
        }
      })
    )
    return { api, wrapper }
  }

  afterEach(() => {
    localStorage.clear()
    document.documentElement.classList.remove("dark", "ui-theme-transitioning")
    document.documentElement.style.removeProperty("--ui-primary")
  })

  it("toggles dark mode and updates --ui-primary accent token", () => {
    let api!: ReturnType<typeof useTheme>

    const Host = defineComponent({
      setup() {
        api = useTheme({ storageKey: false, animate: false })
        return () => null
      }
    })

    const wrapper = mount(Host)

    expect(api.isDark.value).toBe(false)
    expect(document.documentElement.classList.contains("dark")).toBe(false)

    api.toggleTheme()
    expect(api.isDark.value).toBe(true)
    expect(document.documentElement.classList.contains("dark")).toBe(true)

    api.setAccent("#2563eb")
    expect(api.accent.value).toBe("#2563eb")
    expect(document.documentElement.style.getPropertyValue("--ui-primary")).toContain("#2563eb")

    api.resetAccent()
    expect(api.accent.value).toBe(api.defaultAccent)

    wrapper.unmount()
  })

  it("shares one theme between all consumers", async () => {
    const first = use({ animate: false, defaultAccent: "#112233" })
    const second = use()
    expect(second.api.accent.value).toBe("#112233")

    first.api.setTheme("dark")
    expect(second.api.isDark.value).toBe(true)
    second.api.toggleTheme()
    expect(first.api.isDark.value).toBe(false)
    expect(document.documentElement.classList.contains("dark")).toBe(false)

    // The state must not depend on the component that created it
    first.wrapper.unmount()
    second.api.setTheme("dark")
    await nextTick()
    expect(document.documentElement.classList.contains("dark")).toBe(true)
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!)).toEqual({
      mode: "dark",
      accent: "#112233"
    })
    second.wrapper.unmount()

    const next = use({ storageKey: false, defaultAccent: "#445566" })
    expect(next.api.accent.value).toBe("#445566")
    next.wrapper.unmount()
  })

  it("restores a valid saved theme and ignores broken values", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: "dark", accent: "#2563eb" }))
    const valid = use({ animate: false })
    expect(valid.api.isDark.value).toBe(true)
    expect(valid.api.accent.value).toBe("#2563eb")
    valid.wrapper.unmount()

    for (const saved of ['{"mode":"blue","accent":42}', "null", "[]", "{", '"dark"']) {
      localStorage.setItem(STORAGE_KEY, saved)
      const { api, wrapper } = use({ animate: false })
      expect(api.mode.value, saved).toBe("light")
      expect(api.accent.value, saved).toBe(api.defaultAccent)
      expect(() => api.setAccent("#112233")).not.toThrow()
      wrapper.unmount()
    }
  })

  it("hydrates with the server markup and applies the saved theme afterwards", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: "dark" }))
    const report = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")]
    report.forEach((spy) => spy.mockImplementation(() => {}))
    const container = document.createElement("div")
    container.innerHTML = "<p>light</p>"
    const app = createSSRApp(
      defineComponent({
        setup() {
          const { isDark } = useTheme({ animate: false })
          return () => h("p", isDark.value ? "dark" : "light")
        }
      })
    )

    app.mount(container)
    await nextTick()
    expect(container.textContent).toBe("dark")
    report.forEach((spy) => expect(spy).not.toHaveBeenCalled())
    app.unmount()
    vi.restoreAllMocks()
  })
})
