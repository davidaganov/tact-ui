import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { h, nextTick } from "vue"
import { type OptionPickerItem, TactLocaleButton, TactProvider } from "../src"
import { en } from "../src/locales"

const locales: OptionPickerItem[] = [
  { value: "en", label: "English", group: "Global" },
  { value: "ru", label: "Russian", group: "Europe" },
  { value: "tr", label: "Turkish", group: "Europe" }
]

describe("TactLocaleButton", () => {
  const wrappers: ReturnType<typeof mount>[] = []

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers.length = 0
  })

  it("opens locale dialog on click and emits selected locale", async () => {
    const onSelect = vi.fn()

    const wrapper = mount(TactProvider, {
      attachTo: document.body,
      props: { locale: en },
      slots: {
        default: () =>
          h(TactLocaleButton, {
            locales,
            selectedLocale: "en",
            onSelect
          })
      }
    })
    wrappers.push(wrapper)

    const trigger = wrapper.find(`button[aria-label="${en.messages.localePicker.switchLanguage}"]`)
    expect(trigger.exists()).toBe(true)

    await trigger.trigger("click")
    await flushPromises()
    await nextTick()

    const ruBtn = Array.from(document.body.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Russian")
    )
    expect(ruBtn).toBeDefined()
    ruBtn!.click()
    await nextTick()

    expect(onSelect).toHaveBeenCalledWith({ value: "ru", label: "Russian", group: "Europe" })
  })

  it("supports optional text label mode", () => {
    const wrapper = mount(TactLocaleButton, {
      props: {
        locales,
        label: "EN",
        variant: "outline"
      }
    })
    wrappers.push(wrapper)

    expect(wrapper.find("button").text()).toContain("EN")
  })
})
