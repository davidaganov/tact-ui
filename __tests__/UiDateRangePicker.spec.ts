import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it, vi } from "vitest"
import { createSSRApp, h, nextTick, ref } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactDateRangeCalendar, TactDateRangePicker, TactProvider } from "../src"
import { en } from "../src/locales"

describe("TactDateRangePicker", () => {
  const wrappers: ReturnType<typeof mount>[] = []

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers.length = 0
  })

  it("renders compact formatted range trigger and falls back gracefully on invalid dates", () => {
    const valid = mount(TactDateRangePicker, {
      props: {
        from: "2026-08-01",
        to: "2026-08-15",
        testId: "range-picker"
      }
    })
    wrappers.push(valid)

    const validText = valid.find('[data-testid="range-picker"]').text()
    expect(validText).toContain("2026")
    expect(validText).toContain("–")

    const invalid = mount(TactDateRangePicker, {
      props: {
        from: "invalid",
        to: "",
        testId: "range-invalid"
      }
    })
    wrappers.push(invalid)

    expect(invalid.find('[data-testid="range-invalid"]').text()).toContain(
      en.messages.dateRange.selectDate
    )
  })

  it("applies preset immediately in autoApply mode, marks it active, and keeps popover open", async () => {
    const from = ref("2026-08-01")
    const to = ref("2026-08-15")

    const wrapper = mount(TactProvider, {
      attachTo: document.body,
      props: { locale: en },
      slots: {
        default: () =>
          h(TactDateRangePicker, {
            from: from.value,
            to: to.value,
            maxDate: "2026-08-31",
            numberOfMonths: 2,
            testId: "range-trigger",
            "onUpdate:from": (next: string) => {
              from.value = next
            },
            "onUpdate:to": (next: string) => {
              to.value = next
            }
          })
      }
    })
    wrappers.push(wrapper)

    await wrapper.find('[data-testid="range-trigger"]').trigger("click")
    await flushPromises()
    await nextTick()

    const calendar = document.querySelector('[data-testid="range-trigger-calendar"]')
    expect(calendar).not.toBeNull()
    expect(calendar?.querySelectorAll("table").length).toBe(2)

    const presetWeekBtn = Array.from(calendar?.querySelectorAll("button") ?? []).find(
      (btn) => btn.textContent?.trim() === en.messages.dateRange.preset1Week
    )
    expect(presetWeekBtn).toBeDefined()
    presetWeekBtn!.click()
    await nextTick()

    expect(from.value).toBe("2026-08-25")
    expect(to.value).toBe("2026-08-31")
    expect(presetWeekBtn?.getAttribute("aria-pressed")).toBe("true")
    expect(document.querySelector('[data-testid="range-trigger-calendar"]')).not.toBeNull()
  })

  it("applies a forward preset atomically within the date bounds", async () => {
    const wrapper = mount(TactDateRangePicker, {
      attachTo: document.body,
      props: {
        from: "2026-08-29",
        to: "2026-08-30",
        minDate: "2026-08-01",
        maxDate: "2026-08-31",
        presetAnchor: "start",
        presets: [{ key: "week", days: 7, label: "Week" }],
        testId: "forward-range"
      }
    })
    wrappers.push(wrapper)

    await wrapper.get('[data-testid="forward-range"]').trigger("click")
    await flushPromises()
    const calendar = document.querySelector('[data-testid="forward-range-calendar"]')
    const preset = Array.from(calendar?.querySelectorAll("button") ?? []).find(
      (button) => button.textContent?.trim() === "Week"
    )
    expect(preset).toBeDefined()

    preset?.click()
    await nextTick()

    expect(wrapper.emitted("apply")).toEqual([["2026-08-29", "2026-08-31"]])
  })

  it("supports manual confirmation when autoApply is false", async () => {
    const wrapper = mount(TactDateRangePicker, {
      attachTo: document.body,
      props: {
        from: "2026-08-29",
        to: "2026-08-30",
        minDate: "2026-08-01",
        maxDate: "2026-08-31",
        presetAnchor: "start",
        autoApply: false,
        presets: [{ key: "week", days: 7, label: "Week" }],
        testId: "manual-range"
      }
    })
    wrappers.push(wrapper)

    await wrapper.get('[data-testid="manual-range"]').trigger("click")
    await flushPromises()
    const calendar = document.querySelector('[data-testid="manual-range-calendar"]')
    const preset = Array.from(calendar?.querySelectorAll("button") ?? []).find(
      (button) => button.textContent?.trim() === "Week"
    )
    const apply = calendar?.querySelector<HTMLButtonElement>('[data-testid="manual-range-apply"]')
    expect(preset).toBeDefined()
    expect(apply).toBeDefined()

    preset?.click()
    await nextTick()
    expect(wrapper.emitted("apply")).toBeUndefined()

    apply?.click()
    await nextTick()
    expect(wrapper.emitted("apply")).toEqual([["2026-08-29", "2026-08-31"]])
  })

  it("restarts start date when clicking an earlier day while picking end date", async () => {
    const wrapper = mount(TactDateRangePicker, {
      attachTo: document.body,
      props: {
        from: "2026-08-05",
        to: "2026-08-07",
        minDate: "2026-08-01",
        maxDate: "2026-09-30",
        numberOfMonths: 2,
        locale: "en-US",
        testId: "airbnb-flow"
      }
    })
    wrappers.push(wrapper)

    await wrapper.get('[data-testid="airbnb-flow"]').trigger("click")
    await flushPromises()
    await nextTick()

    const getDayTrigger = (iso: string) =>
      document.querySelector<HTMLElement>(
        `[data-testid="airbnb-flow-calendar"] [data-value="${iso}"]`
      )

    getDayTrigger("2026-08-15")?.click()
    await nextTick()
    expect(wrapper.emitted("apply")).toBeUndefined()

    getDayTrigger("2026-08-10")?.click()
    await nextTick()
    expect(wrapper.emitted("apply")).toBeUndefined()

    getDayTrigger("2026-08-18")?.click()
    await nextTick()
    expect(wrapper.emitted("apply")).toEqual([["2026-08-10", "2026-08-18"]])
  })

  it("navigates by one month at a time in two-month mode", async () => {
    const wrapper = mount(TactDateRangePicker, {
      attachTo: document.body,
      props: {
        from: "2026-08-05",
        to: "2026-08-07",
        minDate: "2026-08-01",
        maxDate: "2026-12-31",
        numberOfMonths: 2,
        locale: "en-US",
        testId: "nav-flow"
      }
    })
    wrappers.push(wrapper)

    await wrapper.get('[data-testid="nav-flow"]').trigger("click")
    await flushPromises()
    await nextTick()

    const calendar = document.querySelector('[data-testid="nav-flow-calendar"]')
    expect(calendar?.textContent).toContain("August 2026")
    expect(calendar?.textContent).toContain("September 2026")

    const nextBtn = calendar?.querySelector<HTMLButtonElement>('[data-testid="nav-flow-next"]')
    nextBtn?.click()
    await nextTick()

    expect(calendar?.textContent).toContain("September 2026")
    expect(calendar?.textContent).toContain("October 2026")
  })

  it("hydrates one month from the server and then shows two on a wide screen", async () => {
    let isWide = false
    vi.spyOn(window, "matchMedia").mockImplementation(
      (media) =>
        ({
          media,
          matches: isWide,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn()
        }) as unknown as MediaQueryList
    )
    const report = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")]
    report.forEach((spy) => spy.mockImplementation(() => {}))
    const root = {
      render: () => h(TactDateRangeCalendar, { from: "2026-01-01", to: "2026-01-05" })
    }
    const container = document.createElement("div")
    container.innerHTML = await renderToString(createSSRApp(root))
    const months = () => container.querySelectorAll("table").length
    expect(months()).toBe(1)

    isWide = true
    const app = createSSRApp(root)
    app.mount(container)
    await flushPromises()
    report.forEach((spy) => expect(spy).not.toHaveBeenCalled())
    expect(months()).toBe(2)
    app.unmount()
    vi.restoreAllMocks()
  })

  it("hydrates with the date of the server and then shows the local one", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 11, 31, 20))
    const root = { render: () => h(TactDateRangeCalendar, { from: "", to: "", numberOfMonths: 1 }) }
    const container = document.createElement("div")
    container.innerHTML = await renderToString(createSSRApp(root))
    expect(container.textContent).toContain("December 2026")

    vi.setSystemTime(new Date(2027, 0, 1, 9))
    const report = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")]
    report.forEach((spy) => spy.mockImplementation(() => {}))
    const app = createSSRApp(root)
    app.mount(container)
    await flushPromises()
    report.forEach((spy) => expect(spy).not.toHaveBeenCalled())
    expect(container.textContent).toContain("January 2027")
    const today = container.querySelectorAll("[data-reka-calendar-cell-trigger][data-today]")
    expect([...today].map((cell) => cell.textContent?.trim())).toEqual(["1"])

    app.unmount()
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  it.each([
    ["past dates only", {}, "November 2026", "December 2026"],
    [
      "dates from today on",
      { minDate: "2026-12-25", maxDate: "2027-06-30" },
      "December 2026",
      "January 2027"
    ],
    [
      "future dates only",
      { minDate: "2027-03-10", maxDate: "2027-06-30" },
      "March 2027",
      "April 2027"
    ],
    ["dates up to a past one", { maxDate: "2026-08-31" }, "July 2026", "August 2026"]
  ])("opens an empty calendar near today: %s", (_, limits, ...months) => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(2026, 11, 25, 12))
    const calendar = mount(TactDateRangeCalendar, {
      props: { from: "", to: "", numberOfMonths: 2, ...limits }
    })
    wrappers.push(calendar)
    months.forEach((month) => expect(calendar.text()).toContain(month))
    vi.useRealTimers()
  })
})
