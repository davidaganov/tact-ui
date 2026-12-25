// @vitest-environment node
import { expect, it } from "vitest"
import { createSSRApp } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactTabStrip } from "../src"

it("highlights the selected tab before the browser can measure the tabs", async () => {
  const options = [
    { value: "first", label: "First" },
    { value: "second", label: "Second" }
  ]
  const html = await renderToString(createSSRApp(TactTabStrip, { modelValue: "second", options }))
  const [first, second] = html.match(/<button[^>]*>/g)!

  expect(second).toContain("text-(--ui-primary-on)")
  expect(second).toContain("bg-primary")
  expect(first).not.toContain("bg-primary")
  expect(html.match(/bg-primary/g)).toHaveLength(1)
})
