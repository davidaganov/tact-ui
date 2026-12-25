import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { nextTick } from "vue"
import { type SearchSelectOption, TactSearchSelect } from "../src"

describe("TactSearchSelect", () => {
  const options: SearchSelectOption[] = [
    { value: "us", label: "United States", description: "North America" },
    { value: "tr", label: "Turkey", swatchHex: "#e30a17" }
  ]

  it("renders label with auto-generated id and error message", () => {
    const wrapper = mount(TactSearchSelect, {
      props: {
        options,
        label: "Country",
        error: "Country is required"
      }
    })

    const label = wrapper.find("label")
    expect(label.text()).toBe("Country")
    expect(label.attributes("for")).toBeTruthy()
    expect(wrapper.text()).toContain("Country is required")
  })

  it("displays selectedLabel fallback and emits clear on clear button click", async () => {
    const wrapper = mount(TactSearchSelect, {
      props: {
        options,
        modelValue: "de",
        selectedLabel: "Germany"
      }
    })

    expect(wrapper.text()).toContain("Germany")

    await wrapper.get('button[aria-label="Clear"]').trigger("click")
    expect(wrapper.emitted("clear")).toHaveLength(1)
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([""])
  })

  it("opens dropdown portal and emits select on option click", async () => {
    const wrapper = mount(TactSearchSelect, {
      props: {
        options,
        testId: "country-dropdown"
      },
      attachTo: document.body
    })

    await wrapper.get('[role="combobox"]').trigger("click")
    await flushPromises()
    await nextTick()

    const dropdown = document.body.querySelector('[data-testid="country-dropdown"]')
    expect(dropdown).not.toBeNull()
    expect(dropdown?.textContent).toContain("United States")

    const optionEl = Array.from(dropdown?.querySelectorAll('[role="option"]') ?? []).find((el) =>
      el.textContent?.includes("Turkey")
    ) as HTMLElement | undefined
    optionEl?.click()
    await nextTick()

    expect(wrapper.emitted("select")?.[0]).toEqual([options[1]])
    wrapper.unmount()
  })

  it("emits server queries and displays server results regardless of local text matching", async () => {
    const wrapper = mount(TactSearchSelect, {
      props: { options: [], serverFilter: true, testId: "server-results" },
      attachTo: document.body
    })

    await wrapper.get('[role="combobox"]').trigger("click")
    await flushPromises()
    const dropdown = document.body.querySelector('[data-testid="server-results"]')
    const input = dropdown?.querySelector("input")
    expect(input).not.toBeNull()
    input!.value = "different query"
    input!.dispatchEvent(new Event("input", { bubbles: true }))
    await flushPromises()
    expect(wrapper.emitted("search")?.at(-1)).toEqual(["different query"])

    await wrapper.setProps({ options })
    expect(dropdown?.textContent).toContain("Turkey")
    wrapper.unmount()
  })

  describe("as a combobox", () => {
    const fruits: SearchSelectOption[] = ["Apple", "Banana", "Cherry"].map((label) => ({
      value: label.toLowerCase(),
      label
    }))

    const mountOpen = async (props: Record<string, unknown> = {}) => {
      const wrapper = mount(TactSearchSelect, {
        props: { options: fruits, label: "Fruit", testId: "fruits", ...props },
        attachTo: document.body
      })
      await click(wrapper.get('[role="combobox"]').element)
      return wrapper
    }
    const click = async (element: Element) => {
      element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }))
      ;(element as HTMLElement).click()
      await settle()
    }
    const settle = async () => {
      await flushPromises()
      await new Promise((done) => setTimeout(done, 5))
    }
    const list = () => document.body.querySelector('[data-testid="fruits"]')
    const input = () => list()!.querySelector<HTMLInputElement>("input")!
    const press = async (key: string, init: KeyboardEventInit = {}) => {
      input().dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init })
      )
      await settle()
    }
    const highlighted = () =>
      document.getElementById(input().getAttribute("aria-activedescendant") ?? "")?.textContent

    it("exposes the trigger, the list and the options to assistive technology", async () => {
      const wrapper = await mountOpen({ modelValue: "banana", error: "Required" })
      const trigger = wrapper.get('[role="combobox"]')

      expect(trigger.element.tagName).toBe("BUTTON")
      expect(trigger.attributes("aria-expanded")).toBe("true")
      expect(trigger.attributes("aria-invalid")).toBe("true")
      expect(wrapper.get("label").attributes("for")).toBe(trigger.attributes("id"))
      expect(list()!.querySelector('[role="listbox"]')?.id).toBe(
        input().getAttribute("aria-controls")
      )
      expect(list()!.querySelectorAll('[role="option"]')).toHaveLength(3)
      expect(list()!.querySelector('[aria-selected="true"]')?.textContent).toContain("Banana")
      wrapper.unmount()
    })

    it("moves the highlight with arrows and picks it with Enter", async () => {
      const wrapper = await mountOpen({ modelValue: "banana" })
      expect(highlighted()).toContain("Banana")

      await press("ArrowDown")
      expect(highlighted()).toContain("Cherry")
      await press("ArrowDown")
      expect(highlighted()).toContain("Apple")
      await press("ArrowUp")
      await press("Enter")

      expect(wrapper.emitted("update:modelValue")).toEqual([["cherry"]])
      expect(list()).toBeNull()
      expect(document.activeElement).toBe(wrapper.get('[role="combobox"]').element)
      wrapper.unmount()
    })

    it("does not pick an option while an input method is composing", async () => {
      const wrapper = await mountOpen()
      await press("Enter", { isComposing: true })
      expect(wrapper.emitted("select")).toBeUndefined()
      wrapper.unmount()
    })

    it("closes on a second click on the trigger", async () => {
      const wrapper = await mountOpen()
      expect(list()).not.toBeNull()
      await click(wrapper.get('[role="combobox"]').element)
      expect(list()).toBeNull()
      wrapper.unmount()
    })

    it("clears without opening the list and keeps the focus in the field", async () => {
      const wrapper = mount(TactSearchSelect, {
        props: {
          options: fruits,
          modelValue: "apple",
          testId: "fruits",
          "onUpdate:modelValue": (value: string) => wrapper.setProps({ modelValue: value })
        },
        attachTo: document.body
      })
      const clear = wrapper.get<HTMLButtonElement>('button[aria-label="Clear"]').element
      clear.focus()
      clear.click()
      await settle()

      expect(wrapper.emitted("clear")).toHaveLength(1)
      expect(wrapper.find('button[aria-label="Clear"]').exists()).toBe(false)
      expect(list()).toBeNull()
      expect(document.activeElement).toBe(wrapper.get('[role="combobox"]').element)
      wrapper.unmount()
    })

    it("asks for the initial results once per opening", async () => {
      const wrapper = await mountOpen()
      input().value = "ch"
      input().dispatchEvent(new Event("input", { bubbles: true }))
      await settle()
      expect(highlighted()).toContain("Cherry")

      const trigger = wrapper.get('[role="combobox"]').element
      await click(trigger)
      await click(trigger)
      expect(wrapper.emitted("search")).toEqual([[""], ["ch"], [""]])
      wrapper.unmount()
    })
  })
})
