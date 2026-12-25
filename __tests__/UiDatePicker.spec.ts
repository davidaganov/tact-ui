import { today as calendarToday, getLocalTimeZone } from "@internationalized/date"
import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { h, nextTick, ref } from "vue"
import { TactDatePicker, TactProvider } from "../src"
import { ru } from "../src/locales"

describe("TactDatePicker", () => {
  const wrappers: ReturnType<typeof mount>[] = []

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers.length = 0
  })

  it("renders label, segments, and error message", () => {
    const wrapper = mount(TactDatePicker, {
      props: {
        modelValue: "2026-08-15",
        label: "Start Date",
        error: "Date is required"
      }
    })
    wrappers.push(wrapper)

    expect(wrapper.text()).toContain("Start Date")
    expect(wrapper.text()).toContain("Date is required")
    expect(wrapper.text()).toContain("2026")
  })

  it("opens calendar, navigates month/year views, and selects Today using provider locale", async () => {
    const selected = ref("2026-08-15")
    const expectedToday = calendarToday(getLocalTimeZone()).toString()

    const wrapper = mount(TactProvider, {
      attachTo: document.body,
      props: {
        locale: ru
      },
      slots: {
        default: () =>
          h(TactDatePicker, {
            modelValue: selected.value,
            label: "Дата",
            "onUpdate:modelValue": (next: string) => {
              selected.value = next
            }
          })
      }
    })
    wrappers.push(wrapper)

    await wrapper.find('button[aria-label="Дата"]').trigger("click")
    await flushPromises()
    await nextTick()

    const headingBtn = Array.from(document.body.querySelectorAll("button")).find((btn) =>
      btn.textContent?.includes("2026")
    )
    expect(headingBtn).toBeDefined()
    headingBtn!.click()
    await nextTick()

    const yearToggleBtn = Array.from(document.body.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "2026"
    )
    expect(yearToggleBtn).toBeDefined()
    yearToggleBtn!.click()
    await nextTick()

    const year2025Btn = Array.from(document.body.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === "2025"
    )
    expect(year2025Btn).toBeDefined()
    year2025Btn!.click()
    await nextTick()

    const monthButtons = Array.from(document.body.querySelectorAll("button")).filter((btn) =>
      btn.className.includes("capitalize")
    )
    expect(monthButtons).toHaveLength(12)
    monthButtons[0]!.click()
    await nextTick()

    const todayBtn = Array.from(document.body.querySelectorAll("button")).find(
      (btn) => btn.textContent?.trim() === ru.messages.common.today
    )
    expect(todayBtn).toBeDefined()
    todayBtn!.click()
    await nextTick()

    expect(selected.value).toBe(expectedToday)
  })
})
