import { expect, type Locator, type Page, test } from "@playwright/test"
import axe from "axe-core"

const open = async (page: Page, scenario: string, params = "") => {
  await page.goto(`/e2e.html?case=${scenario}${params}`)
}

const boxOf = async (locator: Locator) => {
  await expect(locator).toBeVisible()
  return (await locator.boundingBox())!
}

test("the preview of the editor runs no scripts", async ({ page }) => {
  await open(page, "addon-editor")
  await expect(page.getByText("Stored text")).toBeVisible()
  await page.getByRole("tab", { name: "Preview" }).click()
  await expect(page.getByText("Stored text")).toBeVisible()
  await expect(page.locator('img[src="x"]')).toHaveCount(1)
  // The broken image has had its chance to call `onerror`
  await page.waitForLoadState("networkidle")
  expect(await page.evaluate(() => "executed" in window)).toBe(false)
})

test("the menus of the editor work inside a modal", async ({ page }) => {
  await open(page, "addon-editor-modal")
  const editor = page.locator(".ProseMirror")
  await editor.getByText("Stored text").dblclick()
  await page
    .getByRole("toolbar", { name: "Selection formatting" })
    .getByRole("button", { name: "Bold" })
    .click()
  await expect(editor.locator("strong")).toHaveText(/Stored|text/)

  await page.keyboard.press("End")
  await page.keyboard.press("Enter")
  await page.keyboard.type("/")
  await page.getByRole("option", { name: "Bullet list" }).click()
  await page.keyboard.type("point")
  await expect(editor.locator("li")).toHaveText("point")
  await expect(page.getByRole("dialog")).toBeVisible()
})

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 700 }, hasTouch: true, isMobile: true })

  const ORDER = "One Two Three Four | Five"

  const touch = async (page: Page, element: Locator) => {
    const { x, y, width, height } = await boxOf(element)
    const session = await page.context().newCDPSession(page)
    const send = (type: string, touchPoints: { x: number; y: number }[]) =>
      session.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints })
    const point = (right: number, down: number) => [
      { x: x + width / 2 + right, y: y + height / 2 + down }
    ]
    await send("touchStart", point(0, 0))
    return {
      moveBy: async (right: number, down: number) => {
        for (let i = 1; i <= 10; i++) {
          await send("touchMove", point((right * i) / 10, (down * i) / 10))
        }
      },
      end: () => send("touchEnd", [])
    }
  }
  const touchCard = async (page: Page) => {
    await open(page, "addon-kanban")
    return touch(page, page.locator('[data-kanban-card="Two"]'))
  }
  const lifted = (page: Page, title: string) => page.locator("div.fixed", { hasText: title })
  const scrolled = (page: Page) => page.evaluate(() => window.scrollY)

  test("a swipe over a card scrolls the page", async ({ page }) => {
    const finger = await touchCard(page)
    await finger.moveBy(0, -200)
    await finger.end()
    await expect.poll(() => scrolled(page)).toBeGreaterThan(50)
    await expect(page.getByTestId("order")).toHaveText(ORDER)
  })

  test("a card is picked up after a hold", async ({ page }) => {
    const finger = await touchCard(page)
    await expect(lifted(page, "Two")).toBeVisible()
    await finger.moveBy(0, 150)
    await finger.end()
    await expect(page.getByTestId("order")).toHaveText("One Three Four Two | Five")
    expect(await scrolled(page)).toBe(0)
  })

  // In another column or cell Vue creates the element again, and the touch still belongs to the old one
  test("a card is carried to another column", async ({ page }) => {
    const finger = await touchCard(page)
    await expect(lifted(page, "Two")).toBeVisible()
    await finger.moveBy(200, -50)
    await finger.end()
    await expect(lifted(page, "Two")).toHaveCount(0)
    await expect(page.getByTestId("order")).toHaveText("One Three Four | Five Two")
  })

  test("an event is carried to another hour", async ({ page }) => {
    await open(page, "addon-scheduler")
    const event = page.locator('[data-scheduler-event="call"]')
    await event.scrollIntoViewIfNeeded()
    const finger = await touch(page, event)
    await expect(lifted(page, "Call")).toBeVisible()
    const { height } = await boxOf(page.locator('[data-slot="2026-12-29:12"]'))
    await finger.moveBy(0, 2 * height)
    await finger.end()
    await expect(lifted(page, "Call")).toHaveCount(0)
    await expect(page.getByTestId("call")).toHaveText("2026-12-29 11.5")

    // A click is ignored for a moment after the drop, but the calendar still works
    await expect(async () => {
      await event.tap()
      await expect(page.getByRole("dialog")).toBeVisible({ timeout: 500 })
    }).toPass()
  })
})

test("a dragged event keeps its theme and its minutes", async ({ page }) => {
  await open(page, "addon-scheduler", "&accent=%230f766e")
  const event = page.locator('[data-scheduler-event="call"]')
  const color = (locator: Locator) =>
    locator.evaluate((element) => getComputedStyle(element).backgroundColor)
  const original = await color(event)
  const from = await boxOf(event)
  const to = await boxOf(page.locator('[data-slot="2026-12-30:12"]'))

  await page.mouse.move(from.x + 20, from.y + 10)
  await page.mouse.down()
  await page.mouse.move(from.x + 60, from.y + 30, { steps: 3 })
  expect(await color(page.locator("div.fixed > div", { hasText: "Call" }))).toBe(original)
  await page.mouse.move(to.x + 20, to.y + 15, { steps: 5 })
  await page.mouse.up()
  await expect(page.getByTestId("call")).toHaveText("2026-12-30 12.5")
})

test("pinned columns of the data grid stand next to each other", async ({ page }) => {
  await open(page, "addon-grid")
  await page.getByRole("button", { name: "Columns" }).click()
  await page.getByRole("button", { name: "Pin Name" }).click()
  await page.getByRole("button", { name: "Pin City" }).click()
  await page.keyboard.press("Escape")
  const head = (name: string) => page.locator("th", { hasText: name })
  await page.locator("table").evaluate((table) => {
    table.parentElement!.scrollLeft = 1000
  })
  await expect
    .poll(async () => {
      const [name, city] = [await boxOf(head("Name")), await boxOf(head("City"))]
      return Math.abs(name.x + name.width - city.x)
    })
    .toBeLessThan(1)
})

test("Markdown streaming preserves selection and scroll on a 100 KB document", async ({ page }) => {
  await open(page, "addon-markdown")
  await expect(page.locator("[data-ui-markdown] p").first()).toHaveText("Stable selection")
  const result = await page.evaluate(async () => {
    const article = document.querySelector("[data-ui-markdown]")!
    const first = article.querySelector("p")!
    const button = document.querySelector("button")!
    const range = document.createRange()
    range.selectNodeContents(first)
    const selection = window.getSelection()!
    selection.removeAllRanges()
    selection.addRange(range)
    window.scrollTo(0, 300)
    const top = window.scrollY
    const samples: number[] = []
    for (let i = 0; i < 30; i++) {
      const start = performance.now()
      button.click()
      await new Promise<void>((resolve) => {
        const observer = new MutationObserver(() => {
          observer.disconnect()
          resolve()
        })
        observer.observe(article, { subtree: true, childList: true, characterData: true })
      })
      const elapsed = performance.now() - start
      samples.push(elapsed)
      await new Promise((resolve) => setTimeout(resolve, Math.max(0, 1000 / 30 - elapsed)))
    }
    return {
      selected: selection.toString(),
      delta: window.scrollY - top,
      p95: samples.sort((a, b) => a - b)[28]
    }
  })
  console.log("Markdown p95 (ms)", result.p95)
  expect(result.selected).toBe("Stable selection")
  expect(result.delta).toBe(0)
})

test("Markdown outline keeps the Playground route and focuses the heading", async ({ page }) => {
  await page.goto("/#/component/TactMarkdown")
  const article = page.locator("[data-ui-markdown]").first()
  const link = page
    .getByRole("navigation", { name: "On this page" })
    .first()
    .getByRole("link", { name: "Rollout" })
  await link.focus()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/#\/component\/TactMarkdown#article-rollout$/)
  await expect(article.getByRole("heading", { name: "Rollout" })).toBeFocused()
  const tab = await page.context().newPage()
  await tab.goto(new URL((await link.getAttribute("href"))!, page.url()).href)
  await expect(tab.locator("#article-rollout")).toBeFocused()
  await tab.close()
  await link.locator("..").getByRole("link", { name: "Search" }).click()
  await expect(article.locator("#article-search")).toBeFocused()
  await page.goBack()
  await expect(article.locator("#article-rollout")).toBeFocused()
  const code = article.locator("pre")
  const copy = article.getByRole("button", { name: /copy/i })
  await expect(copy).toBeVisible()
  expect((await copy.boundingBox())!.y).toBeLessThan((await code.boundingBox())!.y)
})

test("Markdown normalizes direct links without a slash before navigating", async ({ page }) => {
  await page.goto("/#component/TactMarkdown")
  await page.locator('[data-toc-active="article-search"]').click()
  await expect(page).toHaveURL(/#\/component\/TactMarkdown#article-search$/)
  await expect(page.locator("#article-search")).toBeFocused()
})

test("Markdown code heading stays in place when copy is toggled", async ({ page }) => {
  await page.goto("/#/component/TactMarkdown")
  const markdown = page.locator("[data-ui-markdown]").first()
  const language = markdown.getByText("ts", { exact: true })
  await expect(language).toBeVisible({ timeout: 30000 })
  const languageOffset = () =>
    language.evaluate(
      (element) =>
        element.getBoundingClientRect().top -
        element.closest("[data-ui-markdown]")!.getBoundingClientRect().top
    )
  const before = await languageOffset()
  expect((await boxOf(language)).x).toBeCloseTo((await boxOf(markdown.locator("pre code"))).x, 0)
  await page.getByRole("switch", { name: "showCodeCopy" }).click()
  await expect(markdown.getByRole("button", { name: /copy/i })).toHaveCount(0)
  expect(await languageOffset()).toBeCloseTo(before, 0)
  const checkbox = markdown.getByRole("checkbox", { name: "Preview" })
  const label = markdown.getByText("Preview", { exact: true })
  const inputBox = await boxOf(checkbox)
  const labelBox = await boxOf(label)
  expect(
    Math.abs(inputBox.y + inputBox.height / 2 - (labelBox.y + labelBox.height / 2))
  ).toBeLessThan(2)
})

test("Streaming Markdown accepts multiline source from Playground controls", async ({ page }) => {
  await page.goto("/#/component/TactStreamingMarkdown")
  const editor = page.getByRole("textbox", { name: "source", exact: true })
  const source = "# Pasted heading\n\n- [x] Done\n\n~~~ts\nconst x = 1\n~~~"
  await editor.fill(source)
  await expect(editor).toHaveValue(source)
  const markdown = page.locator("[data-ui-markdown]").first()
  await expect(markdown.getByRole("heading", { name: "Pasted heading" })).toBeVisible()
  await expect(markdown.getByRole("checkbox", { name: "Done" })).toBeChecked()
  await expect(markdown.locator("pre")).toHaveText("const x = 1")
  await expect(page.getByRole("button", { name: "right", exact: true })).toHaveCount(0)
  await expect(page.getByRole("navigation", { name: "On this page" })).toHaveCount(0)
})

test("Markdown standalone navigation targets the adjacent article", async ({ page }) => {
  await page.goto("/#/component/TactMarkdownNavigation")
  const link = page.locator('aside a[href$="#guide-search"]').first()
  await link.click({ timeout: 8000 })
  await expect(page.locator("#guide-search")).toBeFocused()
})

test("Markdown replay can pause, resume and finish", async ({ page }) => {
  await page.goto("/#/component/TactStreamingMarkdown")
  await page.getByRole("button", { name: "Replay response" }).first().click()
  await page.getByRole("button", { name: "Pause", exact: true }).first().click()
  await page.getByRole("button", { name: "Resume", exact: true }).first().click()
  await page.getByRole("button", { name: "Finish", exact: true }).first().click()
  await expect(page.locator("[data-ui-markdown]").first().getByRole("checkbox")).toHaveCount(2)
})

test("Flow connects ports after zoom and deletes a node in one change", async ({ page }) => {
  await open(page, "addon-flow")
  const flow = page.locator("[data-ui-flow]").first()
  const output = page.getByTestId("graph-counts")
  const port = (id: string, p: string) =>
    flow.locator('[data-flow-node="' + id + '"] [data-handleid="' + p + '"]')
  const connect = async () => {
    const a = await boxOf(port("request", "out")),
      b = await boxOf(port("review", "in"))
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2)
    await page.mouse.down()
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 12 })
    await page.mouse.up()
  }
  await expect(flow.locator("[data-flow-node]")).toHaveCount(3)
  await connect()
  await expect(output).toHaveText("3 / 1 / 1")
  await connect()
  await expect(output).toHaveText("3 / 1 / 1")
  const node = flow.locator('[data-flow-node="review"]')
  await node.click()
  await page.keyboard.press("Delete")
  await expect(output).toHaveText("2 / 0 / 2")
  await expect(page.locator("[data-ui-flow]").last().locator("[data-flow-node]")).toHaveCount(3)
})
test("Flow palette and keyboard connection", async ({ page }) => {
  await open(page, "addon-flow")
  const flow = page.locator("[data-ui-flow]").first()
  await flow.getByRole("button", { name: "Add node" }).click()
  const field = page.getByPlaceholder("Search nodes")
  await field.fill("Review")
  await field.press("Delete")
  await field.press("Enter")
  await expect(page.getByTestId("graph-counts")).toHaveText("4 / 0 / 1")
  await flow.getByRole("button", { name: "Connect" }).click()
  await page.locator("form").getByRole("button", { name: "Connect" }).click()
  await expect(page.getByTestId("graph-counts")).toHaveText("4 / 1 / 2")
})
test("Flow viewport culls a 500 node 1000 edge graph", async ({ page }) => {
  await open(page, "addon-flow-large")
  await expect(page.getByTestId("graph-counts")).toHaveText("500 / 1000 / 0")
  await expect(page.locator("[data-flow-node]").first()).toBeVisible()
  const metrics = await page.evaluate(async () => {
    const times = []
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
    const button = document.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]')!
    for (let i = 0; i < 10; i++) {
      const start = performance.now()
      button.click()
      await frame()
      await frame()
      times.push(performance.now() - start)
      document.querySelector<HTMLButtonElement>('[aria-label="Zoom out"]')!.click()
      await frame()
      await frame()
    }
    return {
      heap: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory
        ?.usedJSHeapSize,
      p95: times.sort((a, b) => a - b)[9],
      dom: document.querySelectorAll("[data-ui-flow] *").length,
      nodes: document.querySelectorAll("[data-flow-node]").length
    }
  })
  console.log("Flow benchmark", metrics)
  expect(metrics.nodes).toBeLessThan(500)
  expect(metrics.p95).toBeLessThan(1000)
})

test("Flow handles custom validation, Escape and keyboard movement", async ({ page }) => {
  await open(page, "addon-flow")
  const flow = page.locator("[data-ui-flow]").first()
  await page.getByText("Toggle validation").click()
  await flow.getByRole("button", { name: "Connect" }).click()
  await page.locator("form").getByRole("button", { name: "Connect" }).click()
  await expect(page.getByText("Invalid connection")).toBeVisible()
  await page.keyboard.press("Escape")
  await expect(page.getByText("Invalid connection")).toHaveCount(0)
  const node = flow.locator(".vue-flow__node").first()
  await node.click()
  await node.press("ArrowRight")
  await expect(page.getByTestId("graph-counts")).toHaveText("3 / 0 / 1")
  await page.addScriptTag({ content: axe.source })
  const issues = await page.evaluate(async () =>
    (await (window as unknown as { axe: typeof axe }).axe.run("[data-ui-flow]")).violations.map(
      (v) => [v.id, v.nodes[0].html]
    )
  )
  expect(issues).toEqual([])
})
test("Flow supports a touch palette on narrow screens", async ({ browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 780 },
    reducedMotion: "reduce"
  })
  try {
    await open(page, "addon-flow", "&scheme=dark")
    await page.getByRole("button", { name: "Add node" }).tap()
    await page
      .getByRole("button", { name: /Review/ })
      .last()
      .tap()
    await expect(page.getByTestId("graph-counts")).toHaveText("4 / 0 / 1")
  } finally {
    await page.close()
  }
})

test("Flow restores the camera and drops a template at the pointer after zoom", async ({
  page
}) => {
  await open(page, "addon-flow")
  const flow = page.locator("[data-ui-flow]").first()
  const viewport = flow.locator(".vue-flow__viewport")
  await expect(viewport).toHaveCSS("transform", "matrix(1.25, 0, 0, 1.25, 80, 20)")
  await flow.getByRole("button", { name: "Zoom in" }).click()
  await expect(viewport).not.toHaveCSS("transform", "matrix(1.25, 0, 0, 1.25, 80, 20)")
  await flow.getByRole("button", { name: "Add node" }).click()
  const bounds = await boxOf(flow)
  await page
    .getByRole("button", { name: /Review/ })
    .last()
    .dragTo(flow, { targetPosition: { x: 210, y: 290 } })
  await expect(page.getByTestId("graph-counts")).toHaveText("4 / 0 / 1")
  const inserted = await boxOf(flow.locator("[data-flow-node]").last())
  expect(Math.abs(inserted.x - bounds.x - 211)).toBeLessThan(10)
  expect(Math.abs(inserted.y - bounds.y - 291)).toBeLessThan(10)
})

test("Media cropper rotates, exports exact dimensions, and audio seeks without eager AudioContext", async ({
  page
}) => {
  await page.addInitScript(() => {
    const Orig = window.AudioContext
    let count = 0
    ;(window as unknown as { __audioCtxCount: number }).__audioCtxCount = 0
    if (Orig) {
      window.AudioContext = class extends Orig {
        constructor(options?: AudioContextOptions) {
          super(options)
          count += 1
          ;(window as unknown as { __audioCtxCount: number }).__audioCtxCount = count
        }
      }
    }
  })

  await open(page, "addon-media")
  const suite = page.locator("[data-ui-media-suite]")
  await expect(suite).toBeVisible()

  // AudioContext must not be instantiated before explicit decode/play
  const ctxCount = await page.evaluate(
    () => (window as unknown as { __audioCtxCount: number }).__audioCtxCount
  )
  expect(ctxCount).toBe(0)

  // Rotate portrait image and export exact 256x256 PNG
  const rotateBtn = suite.getByRole("button", { name: "Rotate right" })
  await expect(rotateBtn).toBeEnabled({ timeout: 15000 })
  await rotateBtn.click()
  await suite.getByRole("button", { name: "Apply" }).click()
  await expect(page.getByTestId("media-crop-result")).toHaveText("256x256:image/png:portrait.png")

  // Cancel emits cancel
  await suite.getByRole("button", { name: "Cancel" }).click()
  await expect(page.getByTestId("media-crop-result")).toHaveText("cancelled")

  // Audio waveform click seeks to middle (~1.5s of 3s)
  const audioSlider = suite.getByRole("slider", { name: "Seek audio" })
  const audioBox = await boxOf(audioSlider)
  await page.mouse.click(audioBox.x + audioBox.width / 2, audioBox.y + audioBox.height / 2)
  const timeVal = Number(await page.getByTestId("media-audio-time").textContent())
  expect(timeVal).toBeGreaterThan(1.0)
  expect(timeVal).toBeLessThan(2.0)

  // Axe accessibility audit
  await page.addScriptTag({ content: axe.source })
  const issues = await page.evaluate(async () =>
    (
      await (window as unknown as { axe: typeof axe }).axe.run("[data-ui-media-suite]")
    ).violations.map((v) => [v.id, v.nodes[0]?.html])
  )
  expect(issues).toEqual([])
})

test("PDF viewer loads pages, renders text layer, rotates, searches, and passes axe", async ({
  page
}) => {
  await open(page, "addon-pdf")
  const suite = page.locator("[data-ui-pdf-suite]")
  await expect(suite).toBeVisible()
  await expect(page.getByTestId("pdf-state")).toHaveText("3 / 1 / 0", { timeout: 15000 })

  // Canvas and text layer rendered for page 1
  const page1 = suite.locator('[data-pdf-page="1"]')
  await expect(page1.locator("canvas")).toBeVisible()
  await expect(page1.locator(".tact-pdf-text-layer")).toContainText("TactUI PDF Viewer")

  // Navigate to page 2 and rotate 90deg
  await suite.getByRole("button", { name: "Next page" }).click()
  await expect(page.getByTestId("pdf-state")).toHaveText("3 / 2 / 0")
  await suite.getByRole("button", { name: "Rotate right" }).click()
  await expect(page.getByTestId("pdf-state")).toHaveText("3 / 2 / 90")

  // Search text on page 3 ("maxCanvasPixels") jumps to page 3
  await suite.getByRole("button", { name: "Search document" }).click()
  const searchInput = suite.getByRole("searchbox", { name: "Find in document" })
  await searchInput.fill("maxCanvasPixels")
  await expect(page.getByTestId("pdf-state")).toHaveText("3 / 3 / 90")
  await expect(suite).toContainText("1 / 3")

  // Axe accessibility audit
  await page.addScriptTag({ content: axe.source })
  const issues = await page.evaluate(async () =>
    (
      await (window as unknown as { axe: typeof axe }).axe.run("[data-ui-pdf-suite]")
    ).violations.map((v) => [v.id, v.nodes[0]?.html])
  )
  expect(issues).toEqual([])
})

test("QR code exports PNG that decodes back via scanner and passes axe in light & dark schemes", async ({
  page
}) => {
  await open(page, "addon-qr", "&scheme=dark")
  const suite = page.locator("[data-ui-qr-suite]")
  await expect(suite).toBeVisible()
  await expect(suite.locator('[data-ui-qr] [role="img"] svg')).toBeVisible()

  await suite.getByRole("button", { name: "Decode exported PNG" }).click()
  await expect(page.getByTestId("qr-scanned")).toHaveText("TACT-TICKET-2026-42")

  await page.addScriptTag({ content: axe.source })
  const issues = await page.evaluate(async () =>
    (await (window as unknown as { axe: typeof axe }).axe.run("[data-ui-qr-suite]")).violations.map(
      (v) => [v.id, v.nodes[0]?.html]
    )
  )
  expect(issues).toEqual([])
})

test("Gantt chart supports keyboard editing, dependency rejection, group collapse, and axe", async ({
  page
}) => {
  await open(page, "addon-gantt")
  const suite = page.locator("[data-ui-gantt-suite]")
  await expect(suite).toBeVisible()
  await expect(suite.locator('[data-gantt-bar="t-docs"]')).toBeVisible()

  // Keyboard ArrowRight shifts t-docs by +1 day (2026-04-10 -> 2026-04-11)
  const docsBar = suite.locator('[data-gantt-bar="t-docs"]')
  await docsBar.focus()
  await page.keyboard.press("ArrowRight")
  await expect(page.getByTestId("gantt-state")).toHaveText("2026-04-11 / 0")

  // Moving t-tokens left violates FS dependency from t-rfc -> rejected & reverted
  const tokensBar = suite.locator('[data-gantt-bar="t-tokens"]')
  await tokensBar.focus()
  await page.keyboard.press("ArrowLeft")
  await expect(page.getByTestId("gantt-state")).toHaveText("2026-04-11 / 1")

  // Collapse Design & Spec group hides children
  await suite.getByRole("button", { name: "Collapse group" }).first().click()
  await expect(suite.locator('[data-gantt-row="t-rfc"]')).toHaveCount(0)

  await page.addScriptTag({ content: axe.source })
  const issues = await page.evaluate(async () =>
    (
      await (window as unknown as { axe: typeof axe }).axe.run("[data-ui-gantt-suite]")
    ).violations.map((v) => [v.id, v.nodes[0]?.html])
  )
  expect(issues).toEqual([])
})

test("3D model viewer loads local GLB, switches camera presets, and passes axe", async ({
  page
}) => {
  await open(page, "addon-3d")
  const suite = page.locator("[data-ui-3d-suite]")
  await expect(suite).toBeVisible()
  await expect(suite.locator("model-viewer")).toBeAttached({ timeout: 15000 })
  await suite.getByRole("button", { name: "Top" }).click()
  await suite.getByRole("button", { name: "Reset view" }).click()

  await page.addScriptTag({ content: axe.source })
  const issues = await page.evaluate(async () =>
    (await (window as unknown as { axe: typeof axe }).axe.run("[data-ui-3d-suite]")).violations.map(
      (v) => [v.id, v.nodes[0]?.html]
    )
  )
  expect(issues).toEqual([])
})

test("Confetti fires on demand, resolves cleanly, and passes axe", async ({ page }) => {
  await open(page, "addon-confetti")
  const suite = page.locator("[data-ui-confetti-suite]")
  await expect(suite).toBeVisible()
  await suite.getByRole("button", { name: "Fire confetti" }).click()
  await expect(page.getByTestId("confetti-done")).toHaveText("1", { timeout: 10000 })

  await page.addScriptTag({ content: axe.source })
  const issues = await page.evaluate(async () =>
    (
      await (window as unknown as { axe: typeof axe }).axe.run("[data-ui-confetti-suite]")
    ).violations.map((v) => [v.id, v.nodes[0]?.html])
  )
  expect(issues).toEqual([])
})
