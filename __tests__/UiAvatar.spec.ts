import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { h, nextTick } from "vue"
import { AvatarImage } from "reka-ui"
import { TactAvatar, TactProvider } from "../src"
import { en, ru } from "../src/locales"

const dialogHandlers = vi.hoisted(() => [] as ((files: Pick<FileList, "item">) => void)[])

vi.mock("@vueuse/core", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useFileDialog: () => ({
    open: vi.fn(),
    onChange: (handler: (files: Pick<FileList, "item">) => void) => dialogHandlers.push(handler)
  })
}))

describe("TactAvatar", () => {
  it("renders fallback content and emits click in click mode", async () => {
    const wrapper = mount(TactAvatar, {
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
    const wrapper = mount(TactAvatar, {
      props: {
        isUploading: true
      }
    })

    expect(wrapper.find(".animate-spin").exists()).toBe(true)
  })

  it("uses localized labels from TactProvider and allows prop override", () => {
    const localized = mount(TactProvider, {
      props: { locale: ru },
      slots: {
        default: () => h(TactAvatar)
      }
    })
    expect(localized.find("button").attributes("aria-label")).toBe(ru.messages.avatar.change)

    const overridden = mount(TactAvatar, {
      props: { changeLabel: "Upload photo" }
    })
    expect(overridden.find("button").attributes("aria-label")).toBe("Upload photo")
  })

  it("keeps showing the current image until the source changes", async () => {
    const wrapper = mount(TactAvatar, { props: { src: "/old.png" } })
    const skeleton = () => wrapper.find(".skeleton-shimmer").exists()
    await flushPromises()
    expect(skeleton()).toBe(true)

    wrapper.findComponent(AvatarImage).vm.$emit("loadingStatusChange", "loaded")
    await nextTick()
    expect(skeleton()).toBe(false)

    // The upload fails: the parent never changes `src`
    const file = new File(["x"], "new.png", { type: "image/png" })
    dialogHandlers.at(-1)!({ item: () => file })
    expect(wrapper.emitted("upload")).toHaveLength(1)
    await wrapper.setProps({ isUploading: true })
    await wrapper.setProps({ isUploading: false })
    expect(skeleton()).toBe(false)

    await wrapper.setProps({ src: "/new.png" })
    expect(skeleton()).toBe(true)
  })

  it("is labelled by what a click does", () => {
    const view = mount(TactAvatar, { props: { actionMode: "click" } })
    expect(view.get("button").attributes("aria-label")).toBe(en.messages.avatar.view)
  })
})
