import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { nextTick } from "vue"
import { type SearchSelectOption, UiSearchSelect } from "../src"

describe("UiSearchSelect", () => {
  const options: SearchSelectOption[] = [
    { value: "us", label: "United States", description: "North America" },
    { value: "tr", label: "Turkey", swatchHex: "#e30a17" }
  ]

  it("renders label with auto-generated id and error message", () => {
    const wrapper = mount(UiSearchSelect, {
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
    const wrapper = mount(UiSearchSelect, {
      props: {
        options,
        modelValue: "de",
        selectedLabel: "Germany"
      }
    })

    expect(wrapper.text()).toContain("Germany")

    await wrapper.find("button").trigger("click")
    expect(wrapper.emitted("clear")).toHaveLength(1)
    expect(wrapper.emitted("update:modelValue")?.[0]).toEqual([""])
  })

  it("opens dropdown portal and emits select on option click", async () => {
    const wrapper = mount(UiSearchSelect, {
      props: {
        options,
        testId: "country-dropdown"
      },
      attachTo: document.body
    })

    await wrapper.find('[tabindex="0"]').trigger("click")
    await flushPromises()
    await nextTick()

    const dropdown = document.body.querySelector('[data-testid="country-dropdown"]')
    expect(dropdown).not.toBeNull()
    expect(dropdown?.textContent).toContain("United States")

    const optionEl = Array.from(dropdown?.querySelectorAll(".cursor-pointer") ?? []).find((el) =>
      el.textContent?.includes("Turkey")
    ) as HTMLElement | undefined
    optionEl?.click()
    await nextTick()

    expect(wrapper.emitted("select")?.[0]).toEqual([options[1]])
    wrapper.unmount()
  })

  it("emits server queries and displays server results regardless of local text matching", async () => {
    const wrapper = mount(UiSearchSelect, {
      props: { options: [], serverFilter: true, testId: "server-results" },
      attachTo: document.body
    })

    await wrapper.get('[tabindex="0"]').trigger("click")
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
})
