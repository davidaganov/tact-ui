// @vitest-environment node
import { expect, it } from "vitest"
import { createSSRApp, h } from "vue"
import { renderToString } from "vue/server-renderer"
import { TactScrollBlock } from "../src"

it("renders a scroll block with faded edges before browser measurements", async () => {
  const app = createSSRApp({
    render: () => h(TactScrollBlock, { edgeFade: true }, () => "Scrollable content")
  })

  await expect(renderToString(app)).resolves.toContain("Scrollable content")
})
