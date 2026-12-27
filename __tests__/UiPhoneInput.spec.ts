import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { nextTick } from "vue"
import TactPhoneInput from "../src/components/ui/TactPhoneInput.vue"

describe("TactPhoneInput.vue", () => {
  const options = [
    { value: "90_Turkey", display: "+90 (Turkey)" },
    { value: "1_USA", display: "+1 (USA)" }
  ]

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ""
  })

  it("cancels a pending search when the query is cleared", async () => {
    const wrapper = mount(TactPhoneInput, {
      attachTo: document.body,
      props: { options, searchPlaceholder: "Find code" }
    })
    await wrapper.find("button").trigger("click")
    await flushPromises()
    vi.useFakeTimers()
    const search = document.body.querySelector<HTMLInputElement>('input[placeholder="Find code"]')!
    search.value = "Turkey"
    search.dispatchEvent(new Event("input", { bubbles: true }))
    await nextTick()
    document.body.querySelector<HTMLButtonElement>('button[aria-label="Clear"]')!.click()
    await nextTick()
    vi.advanceTimersByTime(300)
    expect(wrapper.emitted("search")).toEqual([[""]])
    wrapper.unmount()
  })

  it("renders dial code, phone number, and error message", () => {
    const wrapper = mount(TactPhoneInput, {
      props: {
        label: "Phone Number",
        code: options[0],
        number: "5551234567",
        options,
        numberError: "Invalid phone"
      },
      global: { mocks: { $t: (k: string) => k } }
    })

    expect(wrapper.text()).toContain("Phone Number")
    expect(wrapper.text()).toContain("+90")
    expect((wrapper.find("input[type='tel']").element as HTMLInputElement).value).toBe("5551234567")
    expect(wrapper.text()).toContain("Invalid phone")
    wrapper.unmount()
  })

  it("selects a country code from portaled popover dropdown", async () => {
    const wrapper = mount(TactPhoneInput, {
      attachTo: document.body,
      props: {
        label: "Phone Number",
        code: options[0],
        number: "",
        options
      },
      global: { mocks: { $t: (k: string) => k } }
    })

    await wrapper.find("button").trigger("click")
    await flushPromises()

    const usaOption = Array.from(document.body.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("+1 (USA)")
    )
    expect(usaOption).toBeDefined()
    usaOption!.click()
    await nextTick()

    expect(wrapper.emitted("update:code")?.at(-1)).toEqual([options[1]])
    wrapper.unmount()
  })

  it("shows server results without filtering them again", async () => {
    const wrapper = mount(TactPhoneInput, {
      attachTo: document.body,
      props: { options, searchPlaceholder: "Find code", serverFilter: true }
    })
    await wrapper.get("button").trigger("click")
    await flushPromises()
    const search = document.body.querySelector<HTMLInputElement>('input[placeholder="Find code"]')!
    search.value = "Ankara"
    search.dispatchEvent(new Event("input", { bubbles: true }))
    await flushPromises()
    expect(document.body.textContent).toContain("+90 (Turkey)")

    await wrapper.setProps({ serverFilter: false })
    expect(document.body.textContent).not.toContain("+90 (Turkey)")
    wrapper.unmount()
  })

  it("defaults dial code to the first available option when code is not provided", () => {
    const wrapper = mount(TactPhoneInput, {
      props: { options }
    })

    expect(wrapper.find("button").text()).toContain("+90")
    expect(wrapper.emitted("update:code")?.[0]).toEqual([options[0]])
    wrapper.unmount()
  })
})
