import { flushPromises, mount } from "@vue/test-utils"
import { beforeEach, describe, expect, it } from "vitest"
import { z } from "zod"
import { h } from "vue"
import { TactFormWizard } from "../src/forms"

interface StepSlot {
  values: Record<string, unknown>
  setFieldValue: (name: string, value: unknown) => void
}
const mountWizard = (steps: Record<string, z.ZodType>, props = {}) =>
  mount(TactFormWizard, {
    props: {
      steps: Object.entries(steps).map(([id, schema]) => ({ id, title: id, schema })) as never,
      ...props
    },
    slots: {
      // Every step has all fields
      step: ({ values, setFieldValue }: StepSlot) =>
        ["from", "to", "name"].map((name) =>
          h("input", {
            name,
            value: values[name] ?? "",
            onInput: (event: Event) => setFieldValue(name, (event.target as HTMLInputElement).value)
          })
        )
    }
  })
type Wizard = ReturnType<typeof mountWizard>
const next = async (wrapper: Wizard) => {
  await wrapper.get("form").trigger("submit")
  await flushPromises()
}
const fill = (wrapper: Wizard, name: string, value: string) =>
  wrapper.get(`input[name="${name}"]`).setValue(value)
const valueOf = (wrapper: Wizard, name: string) =>
  (wrapper.get(`input[name="${name}"]`).element as HTMLInputElement).value

describe("TactFormWizard", () => {
  beforeEach(() => localStorage.clear())

  it("shows an error that belongs to no field", async () => {
    const wrapper = mountWizard({
      first: z
        .object({ from: z.coerce.number(), to: z.coerce.number() })
        .refine(({ from, to }) => from < to, "The end is before the start"),
      second: z.object({})
    })
    await fill(wrapper, "from", "5")
    await fill(wrapper, "to", "1")
    await next(wrapper)
    expect(wrapper.text()).toContain("The end is before the start")
    expect(wrapper.emitted("step-change")).toBeUndefined()

    await fill(wrapper, "to", "9")
    expect(wrapper.text()).not.toContain("The end is before the start")
    await next(wrapper)
    expect(wrapper.emitted("step-change")).toEqual([[1]])
  })

  it("keeps the fields as typed and sends what the schema returns", async () => {
    const wrapper = mountWizard({
      first: z.object({
        name: z
          .string()
          .max(5)
          .transform((name) => `Name: ${name}`)
      }),
      second: z.object({ from: z.coerce.number() })
    })
    await fill(wrapper, "name", "Ann")
    await next(wrapper)
    expect(valueOf(wrapper, "name")).toBe("Ann")

    await wrapper
      .findAll("button")
      .find((button) => button.text() === "Back")!
      .trigger("click")
    await flushPromises()
    await next(wrapper)
    await fill(wrapper, "from", "7")
    await next(wrapper)
    expect(wrapper.emitted("submit")).toEqual([[{ name: "Name: Ann", from: 7 }]])
  })

  it("goes back to a step that is not valid any more", async () => {
    const wrapper = mountWizard({
      first: z.object({ name: z.string().min(3) }),
      second: z.object({})
    })
    await fill(wrapper, "name", "Anna")
    await next(wrapper)
    await fill(wrapper, "name", "A")
    await next(wrapper)
    expect(wrapper.emitted("submit")).toBeUndefined()
    expect(wrapper.emitted("step-change")).toEqual([[1], [0]])
  })

  it("can bring the draft back when the values were not saved", async () => {
    const wrapper = mountWizard({ only: z.object({}) }, { draftKey: "draft" })
    await fill(wrapper, "name", "Ann")
    await next(wrapper)
    expect(localStorage.getItem("draft")).toBeNull()

    ;(wrapper.vm as unknown as { saveDraft: () => void }).saveDraft()
    expect(JSON.parse(localStorage.getItem("draft")!).values).toEqual({ name: "Ann" })
  })
})
