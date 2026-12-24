import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import { AppKitProvider, UiAvatar } from "../src"
import { ru } from "../src/locales"

describe("UiAvatar", () => {
  it("renders fallback content and emits click in click mode", async () => {
    const wrapper = mount(UiAvatar, {
      props: {
        compact: true,
        actionMode: "click"
      },
      slots: {
        fallback: "AB"
      }
    })

    const button = wrapper.find("button")
    expect(button.text()).toContain("AB")

    await button.trigger("click")
    expect(wrapper.emitted("click")).toHaveLength(1)
  })

  it("shows uploading overlay when isUploading is true", () => {
    const wrapper = mount(UiAvatar, {
      props: {
        isUploading: true
      }
    })

    expect(wrapper.find(".animate-spin").exists()).toBe(true)
  })

  it("uses localized labels from AppKitProvider and allows prop override", () => {
    const localized = mount(AppKitProvider, {
      props: { locale: ru },
      slots: {
        default: () => h(UiAvatar)
      }
    })
    expect(localized.find("button").attributes("aria-label")).toBe(ru.messages.avatar.change)

    const overridden = mount(UiAvatar, {
      props: { changeLabel: "Upload photo" }
    })
    expect(overridden.find("button").attributes("aria-label")).toBe("Upload photo")
  })
})
