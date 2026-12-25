import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { nextTick } from "vue"
import {
  BaseLoadingScreen,
  BaseOfflineBanner,
  BaseStatusPage,
  BaseUnsavedChangesDialog
} from "../src"

describe("BaseStatusPage", () => {
  it("renders status metadata and emits action on button click", async () => {
    const wrapper = mount(BaseStatusPage, {
      props: {
        code: "404",
        statusLabel: "Not Found",
        title: "Page not found",
        subtitle: "The requested page does not exist.",
        path: "/missing"
      }
    })

    expect(wrapper.text()).toContain("404")
    expect(wrapper.text()).toContain("Not Found")
    expect(wrapper.text()).toContain("/missing")
    expect(wrapper.text()).toContain("Go home")

    await wrapper.find("button").trigger("click")
    expect(wrapper.emitted("action")).toHaveLength(1)
  })
})

describe("BaseOfflineBanner", () => {
  it("renders default localized message and actions slot", () => {
    const wrapper = mount(BaseOfflineBanner, {
      slots: {
        actions: "<button type='button'>Retry</button>"
      }
    })

    expect(wrapper.attributes("class")).toContain("fixed")
    expect(wrapper.text()).toContain("No internet connection")
    expect(wrapper.text()).toContain("Retry")
  })
})

describe("BaseLoadingScreen", () => {
  it("renders custom logo slot and spinner", () => {
    const wrapper = mount(BaseLoadingScreen, {
      slots: {
        logo: "<span class='custom-logo'>Brand</span>"
      }
    })

    expect(wrapper.find(".custom-logo").text()).toBe("Brand")
    expect(wrapper.find("[role='status'], svg").exists()).toBe(true)
  })
})

describe("BaseUnsavedChangesDialog", () => {
  it("emits discard, stay, and save events when open", async () => {
    const onDiscard = vi.fn()
    const onStay = vi.fn()
    const onSave = vi.fn()

    const wrapper = mount(BaseUnsavedChangesDialog, {
      props: {
        modelValue: true,
        onDiscard,
        onStay,
        onSave
      }
    })

    await nextTick()
    const findByText = (text: string) =>
      Array.from(document.body.querySelectorAll("button")).find(
        (btn) => btn.textContent?.trim() === text
      )

    findByText("Discard")?.click()
    await nextTick()
    expect(onDiscard).toHaveBeenCalledTimes(1)

    findByText("Save")?.click()
    await nextTick()
    expect(onSave).toHaveBeenCalledTimes(1)

    findByText("Stay")?.click()
    await nextTick()
    expect(onStay).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it("treats Escape as staying and cannot be dismissed while saving", async () => {
    const wrapper = mount(BaseUnsavedChangesDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
        saving: true,
        "onUpdate:modelValue": (value: boolean) => wrapper.setProps({ modelValue: value })
      }
    })
    await flushPromises()
    const pressEscape = async () => {
      document.body
        .querySelector('[role="dialog"]')!
        .dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
      await flushPromises()
    }

    await pressEscape()
    expect(wrapper.emitted("stay")).toBeUndefined()
    expect(document.body.querySelector('[role="dialog"][data-state="open"]')).not.toBeNull()

    await wrapper.setProps({ saving: false })
    await pressEscape()
    expect(wrapper.emitted("stay")).toHaveLength(1)
    expect(wrapper.emitted("discard")).toBeUndefined()
    expect(document.body.querySelector('[role="dialog"][data-state="open"]')).toBeNull()
    wrapper.unmount()
  })
})
