import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { h, nextTick } from "vue"
import { AppKitProvider, BaseOptionPickerDialog, type OptionPickerItem } from "../src"
import { ru } from "../src/locales"

const items: OptionPickerItem[] = [
  { value: "us", label: "United States", badge: "US", group: "Americas" },
  { value: "de", label: "Germany", badge: "DE", group: "Europe" },
  { value: "fr", label: "France", badge: "FR", group: "Europe" },
  { value: "jp", label: "Japan", badge: "JP", group: "Asia" }
]

describe("BaseOptionPickerDialog", () => {
  const wrappers: ReturnType<typeof mount>[] = []

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers.length = 0
  })

  it("renders simple variant sorted, excludes specified values, and emits selected item", async () => {
    const onSelect = vi.fn()
    const onUpdateOpen = vi.fn()

    const wrapper = mount(BaseOptionPickerDialog, {
      attachTo: document.body,
      props: {
        modelValue: true,
        variant: "simple",
        items,
        excludedValues: ["JP"],
        selectedValue: "us",
        onSelect,
        "onUpdate:modelValue": onUpdateOpen
      }
    })
    wrappers.push(wrapper)

    await flushPromises()
    await nextTick()

    expect(document.body.textContent).not.toContain("Japan")
    expect(document.body.textContent).toContain("Germany")

    const deBtn = Array.from(document.body.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Germany")
    )
    expect(deBtn).toBeDefined()
    deBtn!.click()
    await nextTick()

    expect(onSelect).toHaveBeenCalledWith({
      value: "de",
      label: "Germany",
      badge: "DE",
      group: "Europe"
    })
    expect(onUpdateOpen).toHaveBeenCalledWith(false)
  })

  it("renders detailed variant with search, group headings, and localized empty state", async () => {
    const wrapper = mount(AppKitProvider, {
      attachTo: document.body,
      props: { locale: ru },
      slots: {
        default: () =>
          h(BaseOptionPickerDialog, {
            modelValue: true,
            variant: "detailed",
            title: "Select region",
            items
          })
      }
    })
    wrappers.push(wrapper)

    await flushPromises()
    await nextTick()

    expect(document.body.textContent).toContain("Select region")
    expect(document.body.textContent).toContain("Europe")
    expect(document.body.textContent).toContain("Americas")

    const input = document.body.querySelector("input") as HTMLInputElement
    expect(input).not.toBeNull()
    input.value = "ger"
    input.dispatchEvent(new Event("input"))
    await nextTick()

    expect(document.body.textContent).toContain("Germany")
    expect(document.body.textContent).not.toContain("United States")

    input.value = "zzzzz"
    input.dispatchEvent(new Event("input"))
    await nextTick()

    expect(document.body.textContent).toContain(ru.messages.common.noResults)
  })
})
