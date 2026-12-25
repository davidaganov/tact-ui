import { flushPromises, mount } from "@vue/test-utils"
import { afterEach, describe, expect, it } from "vitest"
import { nextTick, ref } from "vue"
import { TactTimePicker } from "../src"

describe("TactTimePicker", () => {
  const wrappers: ReturnType<typeof mount>[] = []

  it("allows selecting a bounded time from an empty value", async () => {
    const wrapper = mount(TactTimePicker, {
      attachTo: document.body,
      props: { modelValue: "", min: "10:30", max: "10:45", minuteStep: 15, label: "Time" }
    })
    wrappers.push(wrapper)
    await wrapper.find('button[aria-label="Time"]').trigger("click")
    await flushPromises()
    const hour = Array.from(
      document.body.querySelectorAll<HTMLButtonElement>("button[data-selected]")
    ).find((button) => button.textContent?.trim() === "10")
    expect(hour?.disabled).toBe(false)
    hour?.click()
    await nextTick()
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["10:30"])
  })

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    wrappers.length = 0
  })

  it("renders label, segments, and error message", () => {
    const wrapper = mount(TactTimePicker, {
      props: {
        modelValue: "09:35",
        label: "Reminder time",
        error: "Time is required"
      }
    })
    wrappers.push(wrapper)

    expect(wrapper.text()).toContain("Reminder time")
    expect(wrapper.text()).toContain("Time is required")
    expect(wrapper.text()).toContain("09")
    expect(wrapper.text()).toContain("35")
  })

  it("opens dropdown, enforces min/max bounds, and emits HH:MM on hour/minute selection", async () => {
    const model = ref("09:00")

    const wrapper = mount(TactTimePicker, {
      attachTo: document.body,
      props: {
        modelValue: model.value,
        label: "Pickup time",
        min: "08:00",
        max: "18:00",
        minuteStep: 15,
        "onUpdate:modelValue": (next: string) => {
          model.value = next
          void wrapper.setProps({ modelValue: next })
        }
      }
    })
    wrappers.push(wrapper)

    await wrapper.find('button[aria-label="Pickup time"]').trigger("click")
    await flushPromises()
    await nextTick()

    const optionButtons = Array.from(document.body.querySelectorAll("button[data-selected]"))
    const hour07Btn = optionButtons.find((btn) => btn.textContent?.trim() === "07")
    expect(hour07Btn).toBeDefined()
    expect(hour07Btn?.hasAttribute("disabled")).toBe(true)

    const hour10Btn = optionButtons.find((btn) => btn.textContent?.trim() === "10") as
      HTMLButtonElement | undefined
    expect(hour10Btn).toBeDefined()
    hour10Btn!.click()
    await nextTick()

    expect(model.value).toBe("10:00")

    const minute45Btn = optionButtons.find((btn) => btn.textContent?.trim() === "45") as
      HTMLButtonElement | undefined
    expect(minute45Btn).toBeDefined()
    minute45Btn!.click()
    await nextTick()

    expect(model.value).toBe("10:45")
  })
})
