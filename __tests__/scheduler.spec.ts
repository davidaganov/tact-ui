import { mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { type SchedulerEvent, TactScheduler } from "../src/dates-adv"

const DAY = "2026-12-28"
const events: SchedulerEvent[] = [
  { id: "early", title: "Flight", date: DAY, startHour: 6 },
  { id: "half", title: "Call", date: DAY, startHour: 9.5, durationHours: 1.5 },
  { id: "late", title: "Dinner", date: DAY, startHour: 20, location: "Cafe" }
]

const mountScheduler = (props: Record<string, unknown> = {}) =>
  mount(TactScheduler, { props: { date: DAY, events, ...props }, attachTo: document.body })
type Scheduler = ReturnType<typeof mountScheduler>

const event = (wrapper: Scheduler, id: string) => wrapper.find(`[data-scheduler-event="${id}"]`)
const updated = (wrapper: Scheduler, id: string) =>
  (wrapper.emitted("update:events")!.at(-1)![0] as SchedulerEvent[]).find((item) => item.id === id)

describe("TactScheduler", () => {
  it.each(["week", "day", "timeline"])("shows events outside of the usual hours in %s", (view) => {
    const wrapper = mountScheduler({ view })
    for (const { id } of events) expect(event(wrapper, id).exists(), id).toBe(true)
    expect(wrapper.text()).toContain("06:00")
    wrapper.unmount()

    const usual = mountScheduler({ view, events: [events[1]] })
    expect(usual.text()).not.toContain("07:00")
    expect(usual.text()).not.toContain("18:00")
    usual.unmount()
  })

  it("writes half hours as time", () => {
    const wrapper = mountScheduler()
    expect(event(wrapper, "half").text()).toContain("09:30–11:00")
    wrapper.unmount()
  })

  it("moves an event in the model and keeps its minutes", async () => {
    const wrapper = mountScheduler()
    await event(wrapper, "half").trigger("keydown", { key: "ArrowDown", altKey: true })
    expect(updated(wrapper, "half")).toMatchObject({ date: DAY, startHour: 10.5 })
    await event(wrapper, "half").trigger("keydown", { key: "ArrowRight", altKey: true })
    expect(updated(wrapper, "half")).toMatchObject({ date: "2026-12-29", startHour: 10.5 })
    expect(wrapper.emitted("event-move")!.map(([move]) => move)).toMatchObject([
      { date: DAY, startHour: 10.5 },
      { date: "2026-12-29", startHour: 10.5 }
    ])
    wrapper.unmount()
  })

  it("does not move an event out of the grid", async () => {
    const wrapper = mountScheduler({ events: [{ ...events[1], startHour: 8.5 }] })
    await event(wrapper, "half").trigger("keydown", { key: "ArrowUp", altKey: true })
    expect(wrapper.emitted("event-move")).toBeUndefined()
    wrapper.unmount()
  })

  it.each(["week", "month", "timeline"])("is one tab stop with arrow keys in %s", async (view) => {
    const wrapper = mountScheduler({ view })
    const slots = wrapper.findAll<HTMLButtonElement>("[data-slot-button]")
    const stops = () => slots.filter((slot) => slot.attributes("tabindex") === "0")
    expect(stops()).toHaveLength(1)

    slots[0]!.element.focus()
    await slots[0]!.trigger("keydown", { key: "ArrowRight" })
    expect(document.activeElement).toBe(slots[1]!.element)
    await slots[1]!.trigger("keydown", { key: "Home" })
    await slots[0]!.trigger("keydown", { key: "ArrowLeft" })
    expect(document.activeElement).toBe(slots[0]!.element)
    expect(stops()).toHaveLength(1)
    expect(wrapper.find('[role="button"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it("reports the slot that was clicked", async () => {
    const wrapper = mountScheduler({ showAddButton: false })
    await wrapper.find(`[data-slot="${DAY}:10"] [data-slot-button]`).trigger("click")
    expect(wrapper.emitted("slot-click")![0]![0]).toMatchObject({ date: DAY, hour: 10 })
    wrapper.unmount()
  })

  it("keeps the unusual time and the own data of an edited event", async () => {
    const wrapper = mountScheduler({
      events: [{ ...events[1], startHour: 0, durationHours: 1.5, guests: ["Ann"] }]
    })
    await event(wrapper, "half").trigger("click")
    await wrapper.vm.$nextTick()
    const dialog = document.querySelector('[role="dialog"]')!
    expect(dialog.textContent).toContain("00:00")
    expect(dialog.textContent).toContain("1.5h")
    dialog.querySelector("form")!.dispatchEvent(new Event("submit", { cancelable: true }))
    expect(wrapper.emitted("update-event")![0]![0]).toMatchObject({
      startHour: 0,
      durationHours: 1.5,
      guests: ["Ann"]
    })
    wrapper.unmount()
  })
})
