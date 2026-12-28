import { flushPromises, mount } from "@vue/test-utils"
import { expect, it, vi } from "vitest"
import { TactCodeBlock } from "../src/code"

const requests = vi.hoisted(() => new Map<string, (html: string) => void>())
vi.mock("shiki", () => ({
  codeToHtml: (code: string) =>
    new Promise<string>((resolve) => {
      requests.set(code, resolve)
    })
}))

it("shows the code of the chosen tab, whichever language loads first", async () => {
  const tabs = [
    { label: "a.ts", code: "first" },
    { label: "b.sh", code: "second", lang: "bash" }
  ]
  const wrapper = mount(TactCodeBlock, { props: { tabs } })
  await flushPromises()
  await wrapper.findAll("button")[1]!.trigger("click")
  expect(wrapper.find("pre").text()).toBe("second")

  requests.get("second")!("<pre>second, coloured</pre>")
  await flushPromises()
  requests.get("first")!("<pre>first, coloured</pre>")
  await flushPromises()
  expect(wrapper.find("pre").text()).toBe("second, coloured")
})
