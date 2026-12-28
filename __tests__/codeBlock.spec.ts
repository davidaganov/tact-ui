import { flushPromises, mount } from "@vue/test-utils"
import { expect, it, vi } from "vitest"
import { TactCodeBlock, TactCodeDiff, TactTerminalBlock } from "../src/code"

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

it("shows a command that the app has, also without the chosen package manager", async () => {
  const commands = { npm: "npm run build", bun: "bun run build" }
  const wrapper = mount(TactTerminalBlock, { props: { commands } })
  const selected = () => wrapper.findAll('[aria-selected="true"]').map((tab) => tab.text())
  expect(selected()).toEqual(["npm"])
  expect(wrapper.get("code").text()).toBe("npm run build")

  await wrapper.findAll('[role="tab"]')[1]!.trigger("click")
  expect(selected()).toEqual(["bun"])
  expect(wrapper.get("code").text()).toBe("bun run build")
})

it("colors the changed lines and does not cut long ones", async () => {
  const wrapper = mount(TactCodeDiff, { props: { before: "a\nold", after: "a\nnew" } })
  for (const mode of ["split", "unified"] as const) {
    await wrapper.setProps({ mode })
    expect(wrapper.get(".bg-danger-light").text()).toContain("old")
    expect(wrapper.get(".bg-success-light").text()).toContain("new")
    expect(wrapper.find(".font-mono .truncate").exists()).toBe(false)
  }
})
