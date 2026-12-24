import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { h, nextTick, ref } from "vue"
import {
  BaseFilterMenu,
  BaseSortingMenu,
  type FilterFieldDefinition,
  type FilterValues,
  type SortValue
} from "../src"

describe("BaseSortingMenu", () => {
  const wrappers: ReturnType<typeof mount>[] = []

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers.length = 0
  })

  it("applies updated field and order when confirmed", async () => {
    const sortModel = ref<SortValue>({ field: "name", order: "asc" })

    const wrapper = mount(BaseSortingMenu, {
      attachTo: document.body,
      props: {
        modelValue: sortModel.value,
        options: [
          { label: "Name", value: "name" },
          { label: "Status", value: "status" }
        ],
        "onUpdate:modelValue": (next: SortValue) => {
          sortModel.value = next
        }
      }
    })
    wrappers.push(wrapper)

    await wrapper.find("button").trigger("click")
    await flushPromises()
    await nextTick()

    const descBtn = Array.from(document.body.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("Descending")
    )
    expect(descBtn).toBeDefined()
    descBtn!.click()
    await nextTick()

    const applyBtn = Array.from(document.body.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "Apply"
    )
    applyBtn!.click()
    await nextTick()

    expect(sortModel.value).toEqual({ field: "name", order: "desc" })
  })
})

describe("BaseFilterMenu", () => {
  const wrappers: ReturnType<typeof mount>[] = []

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers.length = 0
  })

  it("renders built-in and custom slotted fields, applies draft, and resets to defaultValues", async () => {
    const filters = ref<FilterValues>({
      status: "active",
      country: "TR",
      keyword: "atlas",
      minCars: "5",
      maxCars: "20"
    })
    const onReset = vi.fn()

    const fields: FilterFieldDefinition[] = [
      {
        key: "status",
        label: "Status",
        type: "select",
        options: [
          { label: "All", value: "all" },
          { label: "Active", value: "active" }
        ]
      },
      {
        key: "country",
        label: "Country",
        type: "custom",
        defaultValue: "all"
      },
      {
        key: "keyword",
        label: "Keyword",
        type: "text"
      },
      {
        key: "cars",
        label: "Cars",
        type: "number-range",
        minKey: "minCars",
        maxKey: "maxCars"
      },
      {
        key: "createdAt",
        label: "Created at",
        type: "date"
      }
    ]

    const wrapper = mount(BaseFilterMenu, {
      attachTo: document.body,
      props: {
        modelValue: filters.value,
        fields,
        defaultValues: {
          status: "all",
          country: "all",
          keyword: "",
          minCars: "",
          maxCars: "",
          createdAt: ""
        },
        "onUpdate:modelValue": (next: FilterValues) => {
          filters.value = next
          void wrapper.setProps({ modelValue: next })
        },
        onReset
      },
      slots: {
        "field-country": (slotProps: { value: string; update: (val: string) => void }) =>
          h(
            "button",
            {
              type: "button",
              "data-testid": "custom-country",
              onClick: () => slotProps.update("DE")
            },
            slotProps.value
          )
      }
    })
    wrappers.push(wrapper)

    expect(wrapper.text()).toContain("4")

    await wrapper.find("button").trigger("click")
    await flushPromises()
    await nextTick()

    const customBtn = document.body.querySelector(
      '[data-testid="custom-country"]'
    ) as HTMLButtonElement
    expect(customBtn.textContent).toBe("TR")
    customBtn.click()
    await nextTick()

    const applyBtn = Array.from(document.body.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "Apply"
    )
    applyBtn!.click()
    await nextTick()

    expect(filters.value.country).toBe("DE")

    await wrapper.find("button").trigger("click")
    await flushPromises()
    await nextTick()

    const resetButtons = Array.from(document.body.querySelectorAll("button")).filter(
      (btn) => btn.textContent?.trim() === "Reset"
    )
    resetButtons[resetButtons.length - 1]!.click()
    await nextTick()

    expect(onReset).toHaveBeenCalledTimes(1)
    expect(filters.value).toEqual({
      status: "all",
      country: "all",
      keyword: "",
      minCars: "",
      maxCars: "",
      createdAt: ""
    })
  })

  it("renders built-in date field inside BaseFilterMenu and resets it cleanly", async () => {
    const filters = ref<FilterValues>({ createdAfter: "2026-08-15" })

    const wrapper = mount(BaseFilterMenu, {
      attachTo: document.body,
      props: {
        modelValue: filters.value,
        fields: [
          {
            key: "createdAfter",
            label: "Created after",
            type: "date",
            min: "2026-01-01",
            max: "2026-12-31"
          }
        ],
        "onUpdate:modelValue": (next: FilterValues) => {
          filters.value = next
          void wrapper.setProps({ modelValue: next })
        }
      }
    })
    wrappers.push(wrapper)

    expect(wrapper.text()).toContain("1")

    await wrapper.find("button").trigger("click")
    await flushPromises()
    await nextTick()

    expect(document.body.textContent).toContain("Created after")
    expect(document.body.textContent).toContain("2026")

    const resetBtn = Array.from(document.body.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "Reset"
    )
    expect(resetBtn).toBeDefined()
    resetBtn!.click()
    await nextTick()

    expect(filters.value.createdAfter).toBe("")
  })
})
