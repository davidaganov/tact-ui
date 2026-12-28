import { flushPromises, mount } from "@vue/test-utils"
import { describe, expect, it } from "vitest"
import { z } from "zod"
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

  it("still requires the other fields", async () => {
    const wrapper = mountForm(z.object({ name: z.string().min(1), email: z.email() }))
    expect(await submit(wrapper)).toBeUndefined()
    expect(Object.keys(wrapper.emitted("invalid")![0]![0] as object).sort()).toEqual([
      "email",
      "name"
    ])
  })
})
