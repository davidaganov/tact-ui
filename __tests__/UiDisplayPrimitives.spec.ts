import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { h } from "vue"
import {
  TactProgressBar,
  TactProvider,
  TactSkeletonLine,
  TactSpinner,
  TactTable,
  TactTableBody,
  TactTableCell,
  TactTableHead,
  TactTableHeader,
  TactTableRow
} from "../src"
import { ru } from "../src/locales"

describe("Display primitives", () => {
  it("renders TactSkeletonLine with custom rounded and class", () => {
    const wrapper = mount(TactSkeletonLine, {
      props: { rounded: "rounded-full", class: "h-4 w-20" },
      attrs: { "data-testid": "sk-line" }
    })

    const el = wrapper.find('[data-testid="sk-line"]')
    expect(el.classes()).toContain("rounded-full")
    expect(el.classes()).toContain("h-4")
  })

  it("uses localized loading aria-label on TactSpinner and TactProgressBar", () => {
    const wrapper = mount(TactProvider, {
      props: { locale: ru },
      slots: {
        default: () => [h(TactSpinner, { size: 32 }), h(TactProgressBar)]
      }
    })

    expect(wrapper.find('[role="status"]').attributes("aria-label")).toBe(
      ru.messages.common.loading
    )
    expect(wrapper.find('[role="progressbar"]').attributes("aria-label")).toBe(
      ru.messages.common.loading
    )
  })

  it("renders TactTable compound elements", () => {
    const wrapper = mount(TactTable, {
      slots: {
        default: () => [
          h(TactTableHeader, null, {
            default: () =>
              h(TactTableRow, null, {
                default: () => h(TactTableHead, null, { default: () => "Col" })
              })
          }),
          h(TactTableBody, null, {
            default: () =>
              h(TactTableRow, null, {
                default: () => h(TactTableCell, { colspan: 2 }, { default: () => "Val" })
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
