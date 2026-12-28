import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { z } from "zod"
import { TactCheckboxGroup, TactDatePicker, TactSelect, TactTagsInput } from "../src"
import { TactAutoForm } from "../src/forms"

const mountForm = (schema: z.ZodObject, initialValues = {}) =>
  mount(TactAutoForm, { props: { schema: schema as never, initialValues } })
const submit = async (wrapper: ReturnType<typeof mountForm>) => {
  await wrapper.find("form").trigger("submit")
  // vee-validate waits for a timer
  await new Promise((resolve) => setTimeout(resolve, 20))
  await flushPromises()
  return wrapper.emitted("submit")?.at(-1)?.[0]
}

describe("TactAutoForm", () => {
  it("lets optional fields stay empty", async () => {
    const wrapper = mountForm(
      z.object({
        name: z.string().min(1),
        email: z.email().optional(),
        note: z.string().min(3).nullable(),
        age: z.number().min(18).optional(),
        team: z.enum(["design", "code"]).optional()
      }),
      { name: "Ann" }
    )
    expect(wrapper.emitted("invalid")).toBeUndefined()
    expect(await submit(wrapper)).toEqual({ name: "Ann", note: null })

    const email = wrapper.find('input[type="email"]')
    await email.setValue("wrong")
    await submit(wrapper)
    expect(wrapper.emitted("invalid")!.at(-1)![0]).toHaveProperty("email")
    await email.setValue("ann@example.com")
    expect(await submit(wrapper)).toMatchObject({ email: "ann@example.com" })
    await email.setValue("")
    expect(await submit(wrapper)).toEqual({ name: "Ann", note: null })
  })

  it("starts with the defaults of the schema", async () => {
    const wrapper = mountForm(
      z.object({
        plan: z.string().default("studio"),
        seats: z.number().default(5),
        news: z.boolean().default(true)
      })
    )
    const values = wrapper
      .findAll("input")
      .map((input) => (input.element as HTMLInputElement).value)
    expect(values).toContain("studio")
    expect(await submit(wrapper)).toEqual({ plan: "studio", seats: 5, news: true })
  })

  it("has a control for dates, lists, literals and passwords", async () => {
    const wrapper = mountForm(
      z.object({
        start: z.date(),
        end: z.iso.date().optional(),
        tags: z.array(z.string()),
        days: z.array(z.enum(["mon", "tue"])),
        size: z.union([z.literal(10), z.literal(20)]),
        password: z.string().transform((text) => text.trim())
      })
    )
    const [start, end] = wrapper.findAllComponents(TactDatePicker)
    start!.vm.$emit("update:modelValue", "2026-05-01")
    end!.vm.$emit("update:modelValue", "2026-05-09")
    wrapper.getComponent(TactTagsInput).vm.$emit("update:modelValue", ["a", "b"])
    wrapper.getComponent(TactCheckboxGroup).vm.$emit("update:modelValue", ["tue"])
    wrapper.getComponent(TactSelect).vm.$emit("update:modelValue", "20")
    await wrapper.get('input[type="password"]').setValue(" secret ")

    expect(await submit(wrapper)).toEqual({
      start: new Date(2026, 4, 1),
      end: "2026-05-09",
      tags: ["a", "b"],
      days: ["tue"],
      size: 20,
      password: "secret"
    })
    expect(start!.props("modelValue")).toBe("2026-05-01")
  })

  it("says why a form cannot be sent when no control shows it", async () => {
    const address = z.object({ street: z.string().min(1, "Street is missing") })
    const wrapper = mountForm(
      z
        .object({ from: z.number(), to: z.number(), address })
        .refine(({ from, to }) => from < to, "The end is before the start") as never,
      { from: 5, to: 1, address: { street: "Main" } }
    )
    expect(wrapper.findAll("input")).toHaveLength(2)
    expect(await submit(wrapper)).toBeUndefined()
    expect(wrapper.get('ul[role="alert"]').text()).toBe("The end is before the start")

    const other = mountForm(z.object({ name: z.string(), address }), { address: { street: "" } })
    expect(await submit(other)).toBeUndefined()
    expect(other.get('ul[role="alert"]').text()).toContain("Street is missing")
  })

  it("takes values that come later and keeps what has been typed", async () => {
    const wrapper = mountForm(z.object({ name: z.string(), city: z.string() }))
    const inputs = () =>
      wrapper.findAll("input").map((input) => (input.element as HTMLInputElement).value)
    await wrapper.setProps({ initialValues: { name: "Ann", city: "Riga" } })
    expect(inputs()).toEqual(["Ann", "Riga"])

    await wrapper.get("input").setValue("Eva")
    await wrapper.setProps({ initialValues: { name: "Bob", city: "Oslo" } })
    expect(inputs()).toEqual(["Eva", "Riga"])
  })

  it("still requires the other fields", async () => {
    const wrapper = mountForm(z.object({ name: z.string().min(1), email: z.email() }))
    expect(await submit(wrapper)).toBeUndefined()
    expect(Object.keys(wrapper.emitted("invalid")![0]![0] as object).sort()).toEqual([
      "email",
      "name"
    ])
  })
})
