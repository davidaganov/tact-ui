// @vitest-environment node
import { expect, it } from "vitest"
import { createSSRApp } from "vue"
import { renderToString, type SSRContext } from "vue/server-renderer"
import { TactScheduler } from "../src/dates-adv"
import { TactRichEditor } from "../src/editor"
import { TactKanbanBoard } from "../src/kanban"

// Vue looks for what the server teleports to `body` at the start of `body`. Nuxt puts it there, but
// the server of a plain Vite app does not. Then Vue takes the app for it and removes the app.
it("teleports nothing to `body` on the server", async () => {
  for (const component of [TactScheduler, TactRichEditor, TactKanbanBoard]) {
    const context: SSRContext = {}
    const html = await renderToString(createSSRApp(component), context)
    expect(html).toContain("<div")
    expect(context.teleports, component.__name).toBeUndefined()
  }
})
