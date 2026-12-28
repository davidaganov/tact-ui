import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TactPromptDialog } from "../src"

const mountPrompt = async (props: Record<string, unknown> = {}) => {
  const wrapper = mount(TactPromptDialog, {
    attachTo: document.body,
    props: {
      title: "Rename",
      defaultValue: "Orbit",
      modelValue: true,
      "onUpdate:modelValue": (modelValue: boolean) => wrapper.setProps({ modelValue }),
      ...props
    }
  })
  await flushPromises()
  return wrapper
}
const getField = () => document.querySelector<HTMLInputElement>('[role="dialog"] input')!
const getButton = (label: string) =>
  Array.from(document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button')).find(
    (button) => button.textContent?.trim() === label
  )!
const type = (value: string) => {
  getField().value = value
  getField().dispatchEvent(new Event("input", { bubbles: true }))
}
const submit = () => {
  document
    .querySelector('[role="dialog"] form')!
    .dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }))
}

afterEach(() => {
  document.body.innerHTML = ""
})

describe("TactPromptDialog", () => {
  it("starts with the default value and the focus in the field when it is created open", async () => {
    const wrapper = await mountPrompt()
    expect(getField().value).toBe("Orbit")
    expect(document.activeElement).toBe(getField())

    type("  Atlas ")
    submit()
    expect(wrapper.emitted("submit")).toEqual([["Atlas"]])
    await flushPromises()
    expect(wrapper.props("modelValue")).toBe(false)
    wrapper.unmount()
  })

  it("forgets the previous value and error when it opens again", async () => {
    const wrapper = await mountPrompt({ validate: () => "Already taken" })
    type("Atlas")
    submit()
    await flushPromises()
    expect(document.body.textContent).toContain("Already taken")

    getButton("Cancel").click()
    await flushPromises()
    await wrapper.setProps({ modelValue: true })
    await flushPromises()
    expect(getField().value).toBe("Orbit")
    expect(document.body.textContent).not.toContain("Already taken")
    wrapper.unmount()
  })

  it("answers once when it is submitted again during the check", async () => {
    let finish: (error?: string) => void = () => {}
    const validate = vi.fn(() => new Promise<string | undefined>((resolve) => (finish = resolve)))
    const wrapper = await mountPrompt({ validate })

    submit()
    submit()
    await flushPromises()
    expect(validate).toHaveBeenCalledOnce()
    expect(getButton("Confirm").disabled).toBe(true)

    finish("Already taken")
    await flushPromises()
    expect(wrapper.emitted("submit")).toBeUndefined()
    expect(getButton("Confirm").disabled).toBe(false)
    expect(document.activeElement).toBe(getField())

    submit()
    finish()
    await flushPromises()
    expect(wrapper.emitted("submit")).toEqual([["Orbit"]])
    wrapper.unmount()
  })

  it("does not answer when it is closed during the check", async () => {
    let finish: () => void = () => {}
    const validate = () => new Promise<undefined>((resolve) => (finish = () => resolve(undefined)))
    const wrapper = await mountPrompt({ validate })

    submit()
    getButton("Cancel").click()
    await flushPromises()
    // Opened again before the answer: it belongs to the previous time
    await wrapper.setProps({ modelValue: true })
    finish()
    await flushPromises()
    expect(wrapper.emitted("cancel")).toHaveLength(1)
    expect(wrapper.emitted("submit")).toBeUndefined()
    expect(wrapper.props("modelValue")).toBe(true)
    expect(getButton("Confirm").disabled).toBe(false)
    wrapper.unmount()
  })

  it("can be submitted again after a failed check", async () => {
    const validate = vi.fn().mockRejectedValueOnce(new Error("Offline")).mockResolvedValue(null)
    const errorHandler = vi.fn()
    const wrapper = await mountPrompt({ validate })
    wrapper.vm.$.appContext.config.errorHandler = errorHandler

    submit()
    await flushPromises()
    expect(errorHandler).toHaveBeenCalledOnce()
    submit()
    await flushPromises()
    expect(wrapper.emitted("submit")).toEqual([["Orbit"]])
    wrapper.unmount()
  })

  it.each([
    ["the cross", () => document.querySelector<HTMLElement>('[aria-label="Close"]')!.click()],
    [
      "Escape",
      () => getField().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
    ],
    ["its button", () => getButton("Cancel").click()]
  ])("is canceled with %s", async (_, close) => {
    const wrapper = await mountPrompt()
    close()
    await flushPromises()
    expect(wrapper.emitted("cancel")).toHaveLength(1)
    expect(wrapper.emitted("update:modelValue")).toEqual([[false]])
    wrapper.unmount()
  })

  it("is not canceled when it is submitted", async () => {
    const wrapper = await mountPrompt()
    submit()
    await flushPromises()
    expect(wrapper.emitted("submit")).toEqual([["Orbit"]])
    expect(wrapper.emitted("cancel")).toBeUndefined()
    wrapper.unmount()
  })
})
