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

  // A row is 56px high here
  it.each([
    [10, 1, 10],
    [0.5, 1, 0.5],
    [10, -56, 9],
    [0.5, 56, 1.5],
    [2, -500, 1]
  ])("resizes an event of %s hours by %s pixels to %s hours", async (from, distance, to) => {
    const item = { id: "long", title: "Shift", date: DAY, startHour: 8, durationHours: from }
    const wrapper = mountScheduler({ events: [item] })
    const send = (type: string, clientY: number, target: EventTarget = window) =>
      target.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientY, bubbles: true }))
    send("pointerdown", 100, wrapper.get('[data-resize-handle="long"]').element)
    send("pointermove", 100 + distance)
    send("pointerup", 100 + distance)
    const change = wrapper.emitted("event-resize")?.[0]?.[0]
    if (from === to) expect(change).toBeUndefined()
    else expect(change).toMatchObject({ durationHours: to })
    wrapper.unmount()
  })

  it("puts events of the same time below each other in the timeline", () => {
    const at = (id: string, startHour: number, durationHours: number) => ({
      ...{ id, title: id, date: DAY, startHour, durationHours },
      resourceId: "room"
    })
    const wrapper = mountScheduler({
      view: "timeline",
      resources: [{ id: "room", name: "Room" }],
      events: [at("a", 9, 3), at("b", 10, 1), at("c", 12, 1)]
    })
    const top = (id: string) => (event(wrapper, id).element as HTMLElement).style.top
    expect(top("a")).not.toBe(top("b"))
    expect(top("c")).toBe(top("a"))
    const row = wrapper.get<HTMLElement>('[data-timeline-resource="room"]')
    expect(row.element.style.minHeight).toBe("128px")
    wrapper.unmount()
  })

  it("opens a day with more events than the month can show", async () => {
    const wrapper = mountScheduler({
      view: "month",
      events: [1, 2, 3, 4, 5].map((id) => ({
        ...{ id: String(id), title: "Event", date: DAY },
        startHour: 8 + id
      }))
    })
    const more = wrapper.findAll("button").find((button) => button.text() === "+2 more")!
    expect(more.attributes("aria-label")).toContain("December 28, 2026")
    await more.trigger("click")
    expect(wrapper.emitted("update:view")).toEqual([["day"]])
    wrapper.unmount()
  })

  it("has one title in the dialog of an event", async () => {
    const wrapper = mountScheduler()
    await event(wrapper, "half").trigger("click")
    const ids = Array.from(document.querySelectorAll('[role="dialog"] [id]'), ({ id }) => id)
    expect(ids.length).toBeGreaterThan(0)
    expect(new Set(ids).size).toBe(ids.length)
    wrapper.unmount()
  })
})
