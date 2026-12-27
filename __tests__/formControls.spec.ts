import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it, vi } from "vitest"
import { defineComponent, h, nextTick, ref } from "vue"
import { renderToString } from "vue/server-renderer"
import {
  TactCheckboxGroup,
  TactConfirmDialog,
  TactForm,
  TactFormField,
  TactInput,
  TactNumberField,
  TactProgressBar,
  TactSelect,
  TactTagsInput
} from "../src"

describe("Form controls", () => {
  it("links the label, hint, external description and dynamic error without replacing the input", async () => {
    const wrapper = mount(TactFormField, {
      props: { label: "Name", hint: "Public", forId: "name" },
      slots: { default: () => h(TactInput, { "aria-describedby": "extra" }) }
    })
    const input = wrapper.get("input")
    expect(input.attributes("id")).toBe("name")
    expect(input.attributes("aria-describedby")).toBe("extra name-hint")
    await wrapper.setProps({ error: "Required" })
    expect(input.attributes("aria-invalid")).toBe("true")
    expect(input.attributes("aria-describedby")).toBe("extra name-hint name-feedback")
    expect(wrapper.get("#name-feedback").text()).toBe("Required")
    await wrapper.setProps({ error: undefined })
    expect(input.attributes("aria-invalid")).toBeUndefined()
    expect(wrapper.get("input").element).toBe(input.element)
  })

  it("links a select trigger during SSR", async () => {
    const html = await renderToString(
      h(TactFormField, { label: "Team", forId: "team", hint: "Choose" }, () =>
        h(TactSelect, { options: [] })
      )
    )
    expect(html).toContain('for="team"')
    expect(html).toContain('id="team"')
    expect(html).toContain('aria-describedby="team-hint"')
  })

  it("validates, focuses, submits named values, clears server errors on edit and resets", async () => {
    const save = vi.fn()
    const errors = ref<Record<string, string>>({})
    const wrapper = mount(
      defineComponent({
        components: { TactForm, TactFormField, TactInput },
        setup: () => ({ save, errors, check: (v: unknown) => (v ? undefined : "Required") }),
        template:
          '<TactForm :errors="errors" @submit="save"><TactFormField label="Name" name="name" :validate="check"><TactInput /></TactFormField></TactForm>'
      }),
      { attachTo: document.body }
    )
    const input = wrapper.get("input")
    await wrapper.get("form").trigger("submit")
    await flushPromises()
    expect(save).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(input.element)
    await input.setValue("Ada")
    await wrapper.get("form").trigger("submit")
    expect(save.mock.calls[0]?.[0]).toEqual({ name: "Ada" })
    errors.value = { name: "Taken" }
    await nextTick()
    expect(wrapper.text()).toContain("Taken")
    await input.setValue("Lin")
    expect(wrapper.text()).not.toContain("Taken")
    await wrapper.get("form").trigger("reset")
    await flushPromises()
    expect(input.element.value).toBe("")
    expect(wrapper.text()).not.toContain("Required")
    wrapper.unmount()
  })

  it.each(["onBlur", "onChange"] as const)(
    "validates required fields in %s mode and resets without revalidating",
    async (validationMode) => {
      const wrapper = mount(TactForm, {
        props: { validationMode },
        slots: {
          default: () => h(TactFormField, { required: true, name: "title" }, () => h(TactInput))
        }
      })
      const input = wrapper.get("input")
      await input.setValue("new")
      await input.setValue("")
      if (validationMode === "onBlur") {
        expect(wrapper.find('[role="alert"]').exists()).toBe(false)
        await input.trigger("focusout")
      }
      expect(wrapper.get('[role="alert"]').text()).toBe("Required")
      await input.setValue("new")
      await wrapper.trigger("reset")
      await flushPromises()
      expect(input.element.value).toBe("")
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    }
  )

  it("parses localized decimals, snaps steps and keeps empty distinct from zero", async () => {
    const wrapper = mount(TactNumberField, {
      props: { locale: "ru-RU", min: 0, max: 2, step: 0.1 }
    })
    const input = wrapper.get("input")
    await input.setValue("1,2")
    await input.trigger("blur")
    await flushPromises()
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([1.2])
    await input.trigger("keydown", { key: "ArrowUp" })
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([1.3])
    await input.setValue("5")
    await input.trigger("blur")
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([2])
    await input.setValue("")
    await input.trigger("blur")
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null])
    wrapper.unmount()
  })

  it("does not turn an IME confirmation into a tag", async () => {
    const wrapper = mount(TactTagsInput)
    const input = wrapper.get("input")
    await input.trigger("compositionstart")
    await input.setValue("東京")
    await input.trigger("keydown", { key: "Enter" })
    await flushPromises()
    expect(wrapper.emitted("update:modelValue")).toBeUndefined()
    await input.trigger("compositionend")
    wrapper.unmount()
  })

  it("pastes, trims, deduplicates and limits tags, then removes one", async () => {
    const wrapper = mount(TactTagsInput, { props: { max: 2 }, attachTo: document.body })
    const input = wrapper.get("input")
    await input.trigger("paste", { clipboardData: { getData: () => "a, a;b,c" } })
    await flushPromises()
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["a", "b"]])
    expect(wrapper.emitted("invalid")).toEqual([["a"], ["c"]])
    await wrapper.get("button").trigger("click")
    await flushPromises()
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([["b"]])
    expect(document.activeElement).toBe(input.element)
    wrapper.unmount()
  })

  it("toggles only visible enabled options and exposes mixed state", async () => {
    const wrapper = mount(TactCheckboxGroup, {
      props: {
        selectAllLabel: "All",
        options: ["a", "b", "c"].map((value) => ({ label: value, value, disabled: value === "c" })),
        modelValue: ["a", "c", "hidden"]
      }
    })
    const all = wrapper.get('[role="checkbox"]')
    expect(all.attributes("aria-checked")).toBe("mixed")
    await all.trigger("click")
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([["a", "c", "hidden", "b"]])
    await wrapper.setProps({ modelValue: ["a", "b", "c", "hidden"] })
    await all.trigger("click")
    expect(wrapper.emitted("update:modelValue")?.[1]).toEqual([["c", "hidden"]])
  })

  it("clamps progress, handles invalid bounds and distinguishes zero from waiting", async () => {
    const wrapper = mount(TactProgressBar)
    expect(wrapper.attributes("aria-valuenow")).toBeUndefined()
    await wrapper.setProps({ value: 0, max: 0 })
    expect(wrapper.attributes("aria-valuenow")).toBe("0")
    expect(wrapper.attributes("aria-valuemax")).toBe("100")
    await wrapper.setProps({ value: 3, max: 4 })
    expect(wrapper.get('[role="progressbar"] > div').attributes("style")).toContain("75%")
    await wrapper.setProps({ value: 5 })
    expect(wrapper.attributes("aria-valuenow")).toBe("4")
  })

  it("focuses cancel even before focusable custom content in a critical dialog", async () => {
    const wrapper = mount(TactConfirmDialog, {
      attachTo: document.body,
      props: { critical: true, modelValue: true, title: "Remove?" },
      slots: { default: "<input />" }
    })
    await flushPromises()
    const dialog = document.querySelector('[role="alertdialog"]')
    expect(dialog).toBeTruthy()
    expect(dialog?.querySelector("[data-ui-cancel]")).toBe(document.activeElement)
    wrapper.unmount()
  })
})
