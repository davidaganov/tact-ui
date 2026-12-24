import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import {
  AppKitProvider,
  SkeletonLine,
  UiProgressBar,
  UiSpinner,
  UiTable,
  UiTableBody,
  UiTableCell,
  UiTableHead,
  UiTableHeader,
  UiTableRow
} from "../src"
import { ru } from "../src/locales"

describe("Display primitives", () => {
  it("renders SkeletonLine with custom rounded and class", () => {
    const wrapper = mount(SkeletonLine, {
      props: { rounded: "rounded-full", class: "h-4 w-20" },
      attrs: { "data-testid": "sk-line" }
    })

    const el = wrapper.find('[data-testid="sk-line"]')
    expect(el.classes()).toContain("rounded-full")
    expect(el.classes()).toContain("h-4")
  })

  it("uses localized loading aria-label on UiSpinner and UiProgressBar", () => {
    const wrapper = mount(AppKitProvider, {
      props: { locale: ru },
      slots: {
        default: () => [h(UiSpinner, { size: 32 }), h(UiProgressBar)]
      }
    })

    expect(wrapper.find('[role="status"]').attributes("aria-label")).toBe(
      ru.messages.common.loading
    )
    expect(wrapper.find('[role="progressbar"]').attributes("aria-label")).toBe(
      ru.messages.common.loading
    )
  })

  it("renders UiTable compound elements", () => {
    const wrapper = mount(UiTable, {
      slots: {
        default: () => [
          h(UiTableHeader, null, {
            default: () =>
              h(UiTableRow, null, {
                default: () => h(UiTableHead, null, { default: () => "Col" })
              })
          }),
          h(UiTableBody, null, {
            default: () =>
              h(UiTableRow, null, {
                default: () => h(UiTableCell, { colspan: 2 }, { default: () => "Val" })
              })
          })
        ]
      }
    })

    expect(wrapper.find("th").text()).toBe("Col")
    expect(wrapper.find("td").attributes("colspan")).toBe("2")
    expect(wrapper.find("td").text()).toBe("Val")
  })
})
