import { expect, type Locator, type Page, test } from "@playwright/test"
import axe from "axe-core"

const PRESETS = [
  "minimal",
  "soft",
  "glass",
  "studio",
  "terminal",
  "bold",
  "native",
  "luxury",
  "cockpit",
  "win95",
  "neuroslop"
]
const POPUPS = [
  "TactSelect",
  "TactSearchSelect",
  "TactPhoneInput",
  "TactDropdown",
  "TactColorPicker",
  "TactDatePicker",
  "TactTimePicker",
  "TactDateRangePicker",
  "TactFilterMenu",
  "TactSortingMenu"
]

const openCase = async (page: Page, name: string, params: Record<string, string> = {}) => {
  await page.goto(`/e2e.html?${new URLSearchParams({ case: name, ...params })}`)
  await expect(page.locator("main")).toBeVisible()
}
const events = (page: Page) => page.getByTestId("events")
const popper = (page: Page) => page.locator("[data-reka-popper-content-wrapper]")

// Reka UI starts to listen for clicks outside in the next task
const nextTask = (page: Page) => page.evaluate(() => new Promise((resolve) => setTimeout(resolve)))

const openPopup = async (page: Page, popup: string) => {
  const buttons = page.getByTestId("fields").locator('button:not([aria-label="Clear"])')
  await (popup === "TactSelect" ? buttons.first() : buttons.last()).click()
  await expect(popper(page)).toBeVisible()
  await nextTask(page)
}

const isOnTop = (element: Locator) =>
  element.evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect()
    return node.contains(document.elementFromPoint(x + width / 2, y + height / 2))
  })
const styleOf = (element: Locator, property: "boxShadow" | "opacity" | "zIndex") =>
  element.evaluate((node, name) => getComputedStyle(node)[name], property)

test.describe("overlays", () => {
  for (const popup of POPUPS) {
    test(`${popup} opens above its dialog and closes without it`, async ({ page }) => {
      await openCase(page, "dialog", { popup })
      await openPopup(page, popup)
      await expect.poll(() => isOnTop(popper(page))).toBe(true)
      const dialog = page.getByTestId("dialog")
      expect(await dialog.evaluate((node) => node.scrollHeight - node.clientHeight)).toBe(0)

      await page.mouse.click(20, 700)
      await expect(popper(page)).toBeHidden()
      await expect(dialog).toBeVisible()
    })
  }

  test("a click that closes a popup keeps the drawer open", async ({ page }) => {
    test.setTimeout(60_000)
    for (const popup of POPUPS) {
      await openCase(page, "dialog", { popup, surface: "drawer" })
      await openPopup(page, popup)
      await page.mouse.click(300, 700)
      await expect(popper(page), popup).toBeHidden()
      await expect(page.getByTestId("dialog"), popup).toBeVisible()
    }
  })

  test("critical confirmation protects against outside clicks and restores drawer focus", async ({
    page
  }) => {
    await openCase(page, "critical")
    const trigger = page.getByRole("button", { name: "Delete", exact: true })
    await trigger.click()
    const panel = page.getByRole("alertdialog")
    await expect(panel).toHaveAccessibleName("Delete the project?")
    await expect(panel).toHaveAccessibleDescription("This cannot be undone.")
    await expect(panel.getByRole("button", { name: "Cancel" })).toBeFocused()
    await page.mouse.click(10, 10)
    await expect(panel).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
  })

  test("a modal opened from another one is above it", async ({ page }) => {
    await openCase(page, "nested")
    const [dialog, drawer, nestedDialog] = ["dialog", "drawer", "nested-dialog"].map((id) =>
      page.getByTestId(id)
    ) as [Locator, Locator, Locator]

    await dialog.getByRole("button", { name: "Open project" }).click()
    // At once: a level that is set later would be reached only at the end of a transition
    expect(Number(await styleOf(drawer, "zIndex"))).toBeGreaterThan(
      Number(await styleOf(dialog, "zIndex"))
    )
    await expect.poll(() => isOnTop(drawer)).toBe(true)
    await drawer.getByRole("combobox").click()
    await expect.poll(() => isOnTop(popper(page))).toBe(true)
    await page.keyboard.press("Escape")
    await expect(popper(page)).toBeHidden()

    await drawer.getByRole("button", { name: "Delete" }).click()
    await expect.poll(() => isOnTop(nestedDialog)).toBe(true)

    // Every Escape closes only the modal on top
    await page.keyboard.press("Escape")
    await expect(nestedDialog).toBeHidden()
    await expect.poll(() => isOnTop(drawer)).toBe(true)
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
    await expect.poll(() => isOnTop(dialog)).toBe(true)
  })

  test("a closing drawer leaves the screen completely", async ({ page }) => {
    await openCase(page, "drawer")
    const drawer = page.getByRole("dialog")
    await expect(drawer).toBeVisible()
    await finishAnimations(page)
    // Slow enough to look at the end of the animation before the drawer is removed
    await page.addStyleTag({
      content: '[role="dialog"][data-state="closed"] { animation-duration: 10s !important }'
    })
    await page.keyboard.press("Escape")
    await expect(drawer).toHaveAttribute("data-state", "closed")
    const stillVisible = await drawer.evaluate((panel) => {
      for (const animation of panel.getAnimations()) animation.finish()
      const { right, transform, width } = getComputedStyle(panel)
      return parseFloat(width) + parseFloat(right) - new DOMMatrix(transform).m41
    })
    expect(stillVisible).toBeCloseTo(0)
  })

  test("the page behind a dialog stays in place", async ({ page }) => {
    await openCase(page, "page")
    await page.addStyleTag({ content: "body { padding-right: 24px }" })
    await page.evaluate(() => window.scrollTo(0, 300))
    const readPage = () =>
      page.evaluate(() => {
        const { x, y } = document.querySelector("header")!.getBoundingClientRect()
        return { x, y, scrollY, padding: getComputedStyle(document.body).paddingRight }
      })
    const before = await readPage()
    expect(before).toMatchObject({ y: 0, scrollY: 300, padding: "24px" })

    await page.getByRole("button", { name: "Open" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    await expect(page.locator("body")).toHaveCSS("pointer-events", "none")
    expect(await readPage()).toEqual(before)

    await page.mouse.wheel(0, 200)
    await page.keyboard.press("Escape")
    await expect(page.getByRole("dialog")).toBeHidden()
    await expect(page.locator("body")).not.toHaveCSS("pointer-events", "none")
    expect(await readPage()).toEqual(before)
  })

  test("the page scrolls under an open menu, but does not get the click that closes it", async ({
    page
  }) => {
    await openCase(page, "page")
    await page.getByRole("button", { name: "Actions" }).click()
    await expect(page.getByRole("menu")).toBeVisible()
    await page.mouse.wheel(0, 300)
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0)
    const header = page.locator("header")
    expect(await header.evaluate((node) => node.getBoundingClientRect().y)).toBe(0)

    const button = (await page
      .getByRole("button", { name: "Open", includeHidden: true })
      .boundingBox())!
    await page.mouse.click(button.x + 5, button.y + 5)
    await expect(page.getByRole("menu")).toBeHidden()
    await expect(page.getByRole("dialog")).toBeHidden()
    await expect(page.locator("html")).not.toHaveAttribute("data-ui-menu-open")
  })

  test("the scrollbar gutter is dimmed together with the page", async ({ page }) => {
    await openCase(page, "page")
    const root = page.locator("html")
    const hasGutter = await root.evaluate(
      (node) => window.innerWidth > node.getBoundingClientRect().width
    )
    test.skip(!hasGutter, "The browser draws scrollbars over the page")
    const readColor = () => root.evaluate((node) => getComputedStyle(node).backgroundColor)
    const before = await readColor()

    await page.getByRole("button", { name: "Open" }).click()
    await expect(page.getByRole("dialog")).toBeVisible()
    const dimmed = await readColor()
    expect(dimmed).not.toBe(before)
    await root.evaluate((node) => node.classList.add("dark"))
    expect(await readColor()).not.toBe(dimmed)

    await page.keyboard.press("Escape")
    await expect.poll(readColor).toBe(before)
  })

  test("a tooltip is above the dialog", async ({ page }) => {
    await openCase(page, "dialog", { popup: "TactTooltip" })
    await page.getByRole("button", { name: "Delete the project" }).hover()
    await expect(popper(page)).toBeVisible()
    const layers = [popper(page), page.getByTestId("dialog")].map(async (element) =>
      Number(await styleOf(element, "zIndex"))
    )
    const [tooltip, dialog] = await Promise.all(layers)
    expect(tooltip).toBeGreaterThan(dialog!)
  })

  test("dismissing a toast keeps the dialog open", async ({ page }) => {
    await openCase(page, "toasts")
    const toasts = page.locator("[data-toast-id]")
    await expect(toasts).toHaveCount(4)
    await toasts.first().getByRole("button").click()
    await expect(toasts).toHaveCount(3)
    await expect(page.getByTestId("dialog")).toBeVisible()
  })

  for (const align of ["start", "center", "end"]) {
    test(`the filter menu fits a phone when its button is at the ${align}`, async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 700 })
      await openCase(page, "filters", { align })
      await page.getByRole("button", { name: "Filters" }).click()
      await expect(page.getByRole("button", { name: "Apply" })).toBeInViewport({ ratio: 1 })
      const box = (await popper(page).boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(375)
    })
  }
})

test.describe("typing and focus", () => {
  test("live validation does not interrupt typing", async ({ page }) => {
    await openCase(page, "fields")
    const field = page.getByPlaceholder("Live validation")
    await field.click()
    await page.keyboard.type("hello world")
    await expect(field).toHaveValue("hello world")
    await expect(field).toBeFocused()
  })

  test("focus is visible in an invalid field and in the calendar", async ({ page }) => {
    await openCase(page, "fields")
    const box = page.getByLabel("Email").locator("..")
    const idle = await styleOf(box, "boxShadow")
    await page.getByLabel("Email").focus()
    await expect.poll(() => styleOf(box, "boxShadow")).not.toBe(idle)

    await page.getByRole("button", { name: "Date" }).click()
    const day = page.getByRole("button", { name: /August 13, 2026/ })
    const idleDay = await styleOf(day, "boxShadow")
    await page.getByRole("button", { name: /August 12, 2026/ }).focus()
    await page.keyboard.press("ArrowRight")
    await expect(day).toBeFocused()
    await expect.poll(() => styleOf(day, "boxShadow")).not.toBe(idleDay)
  })

  test("no field makes an iPhone zoom in", async ({ page }) => {
    // The page with all components has to load every addon first
    test.slow()
    test.setTimeout(60_000)
    const findSmallFields = async () => {
      // The rule exists only on iOS, so its condition is replaced with one that is true here
      await page.evaluate(() => {
        for (const style of document.querySelectorAll("style")) {
          style.textContent = style.textContent!.replaceAll(
            "-webkit-touch-callout: none",
            "display: block"
          )
        }
      })
      const fields = page.locator(
        'input:not([type="checkbox"], [type="radio"], [type="range"], [type="file"], [type="hidden"]), textarea, [contenteditable="true"]'
      )
      await expect(fields).not.toHaveCount(0, { timeout: 60_000 })
      return fields.evaluateAll((nodes) =>
        nodes
          .filter((node) => parseFloat(getComputedStyle(node).fontSize) < 16)
          .map((node) => node.outerHTML)
      )
    }

    for (const name of ["catalog", "palette"]) {
      await openCase(page, name)
      expect(await findSmallFields(), name).toEqual([])
    }
    for (const popup of [
      "TactSearchSelect",
      "TactPhoneInput",
      "TactColorPicker",
      "TactFilterMenu"
    ]) {
      await openCase(page, "dialog", { popup })
      await openPopup(page, popup)
      expect(await findSmallFields(), popup).toEqual([])
    }
    await openCase(page, "selects")
    await page.getByRole("combobox", { name: "Team" }).click()
    expect(await findSmallFields(), "TactSelect").toEqual([])
  })

  test("the search select works without a mouse", async ({ page }) => {
    await openCase(page, "selects")
    const trigger = page.getByRole("combobox", { name: "Country" })
    const list = page.getByTestId("list")

    await trigger.focus()
    await page.keyboard.press("ArrowDown")
    await expect(list).toBeVisible()
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    await expect(list).toBeHidden()
    await expect(trigger).toHaveText("Option 3")
    await expect(trigger).toBeFocused()

    await page.keyboard.press("Tab")
    await page.keyboard.press("Enter")
    await expect(events(page)).toHaveText("clear")
    await expect(list).toBeHidden()
    await expect(trigger).toBeFocused()

    await trigger.click()
    await expect(list).toBeVisible()
    await trigger.click()
    await expect(list).toBeHidden()
  })

  test("hovering an option does not stop the search in a select", async ({ page }) => {
    await openCase(page, "selects")
    await page.getByRole("combobox", { name: "Team" }).click()
    const search = page.getByPlaceholder("Search")
    await search.click()
    await page.keyboard.type("Opt")
    await page.getByRole("option").nth(3).hover()
    await page.keyboard.type("ion 5")
    await expect(search).toHaveValue("Option 5")
  })

  test("hidden links are not in the tab order", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 700 })
    await openCase(page, "hidden")
    await page.getByRole("button", { name: "Before" }).focus()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("button", { name: "Details" })).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(page.getByRole("button", { name: "After" })).toBeFocused()
  })
})

test.describe("cards, images and scrolling", () => {
  test("a link card opens with Enter", async ({ page }) => {
    await openCase(page, "cards")
    await page.getByRole("link", { name: "Projects" }).focus()
    await page.keyboard.press("Enter")
    await expect(page).toHaveURL(/#opened$/)
  })

  test("controls inside a clickable card keep their keys", async ({ page }) => {
    await openCase(page, "cards")
    await page.getByRole("button", { name: "Archive" }).focus()
    await page.keyboard.press("Enter")
    await page.getByLabel("Note").click()
    await page.keyboard.type("a b c")
    await expect(page.getByLabel("Note")).toHaveValue("a b c")
    await expect(events(page)).toHaveText("button")
  })

  test("a clickable card reacts to a click anywhere but on its controls", async ({ page }) => {
    await openCase(page, "cards")
    // `force`: the text is covered by the action of the card, which is what should get the click
    await page.getByText("Members and billing").click({ force: true })
    await expect(events(page)).toHaveText("card")
    await page.getByRole("button", { name: "Archive" }).click()
    await expect(events(page)).toHaveText("card,button")
    await page.getByRole("button", { name: "Settings" }).focus()
    await page.keyboard.press("Space")
    await expect(events(page)).toHaveText("card,button,card")

    await page.getByText("Beta").hover()
    await expect(page.getByRole("tooltip")).toHaveText("Not finished yet")
  })

  test("a click on a picture selects it", async ({ page }) => {
    await openCase(page, "images")
    await page.getByRole("img", { name: "b.svg" }).click()
    await expect(events(page)).toHaveText("select b.svg")
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  test("picture actions are visible on a touch screen", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await openCase(page, "images")
    const toolbar = page.getByRole("button", { name: "Remove" }).first().locator("..")
    expect(await styleOf(toolbar, "opacity")).toBe("1")
    await context.close()
  })

  test("the time picker opens at the selected time", async ({ page }) => {
    await openCase(page, "dialog", { popup: "TactTimePicker" })
    await openPopup(page, "TactTimePicker")
    await expect(
      popper(page).getByRole("button", { name: "10", exact: true }).first()
    ).toBeInViewport()
  })

  test("scrollToBottom() reaches the end of the content", async ({ page }) => {
    await openCase(page, "scroll")
    await expect(page.getByText("Line 60", { exact: true })).not.toBeInViewport()
    await page.getByRole("button", { name: "Scroll down" }).click()
    await expect(page.getByText("Line 60", { exact: true })).toBeInViewport()
  })

  test("a scroll block fits into flex and grid layouts and scrolls there", async ({ page }) => {
    await openCase(page, "scroll-layouts")
    for (const layout of ["column", "row", "grid"]) {
      const sizes = await page.getByTestId(layout).evaluate((frame) => {
        const viewport = frame.querySelector("[data-reka-scroll-area-viewport]")!
        return {
          sticksOut: [
            frame.scrollWidth - frame.clientWidth,
            frame.scrollHeight - frame.clientHeight
          ],
          scrolls: [
            viewport.scrollWidth > viewport.clientWidth,
            viewport.scrollHeight > viewport.clientHeight
          ]
        }
      })
      expect(sizes, layout).toEqual({ sticksOut: [0, 0], scrolls: [true, true] })
    }
  })
})

// Colours are measured after the opening animation. `Animation.finished` is not enough: it rejects
// when the animation is cancelled, for example by a transition that starts over.
const finishAnimations = (page: Page) =>
  page.waitForFunction(() =>
    document
      .getAnimations()
      .every(
        ({ playState, effect }) =>
          playState !== "running" || effect?.getComputedTiming().iterations === Infinity
      )
  )

const runAxe = async (page: Page, options: axe.RunOptions, exclude: string[] = []) => {
  await finishAnimations(page)
  await page.addScriptTag({ content: axe.source })
  return page.evaluate(
    async ({ runOptions, excludeSelectors }) => {
      const engine = (window as Window & { axe?: typeof axe }).axe!
      const context = excludeSelectors.length
        ? { include: [document.documentElement], exclude: excludeSelectors.map((s) => [s]) }
        : document
      const { violations, incomplete } = await engine.run(context, runOptions)
      const [failed, skipped] = [violations, incomplete].map((results) =>
        results.flatMap(({ id, nodes }) =>
          nodes.map(({ html, any }) => `${id}: ${any[0]?.data?.contrastRatio ?? ""} ${html}`)
        )
      )
      return { failed: failed!, skipped: skipped! }
    },
    { runOptions: options, excludeSelectors: exclude }
  )
}

const findViolations = async (page: Page, options: axe.RunOptions) =>
  (await runAxe(page, options)).failed

const findUnreadableText = async (page: Page) => {
  // axe skips text on a texture without a word, so there must be neither textures nor skipped text
  await page.addStyleTag({
    content: ".ui-background, [data-ui-gradient] { background-image: none !important }"
  })
  // SVG <text> inside ECharts and VueFlow canvases uses SVG fill rather than CSS color, which axe cannot resolve
  const { failed, skipped } = await runAxe(page, { runOnly: ["color-contrast"] }, [
    '[role="img"] svg',
    "[data-ui-flow] svg"
  ])
  return [...failed, ...skipped]
}

test("tabs that do not fit scroll inside their strip", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 })
  await openCase(page, "tabs", { selected: "v7" })
  const strips = await page.getByRole("tablist").all()
  expect(strips).toHaveLength(7)

  const expectSelected = async (name: string) => {
    for (const strip of strips) {
      const variant = (await strip.getAttribute("aria-label"))!
      const cutLabels = await strip
        .locator('[role="tab"] > span')
        .evaluateAll((labels) => labels.filter((label) => label.scrollWidth > label.clientWidth))
      expect(cutLabels, variant).toEqual([])
      const tab = strip.getByRole("tab", { selected: true })
      await expect(tab, variant).toHaveText(name)
      await expect(tab, variant).toBeInViewport({ ratio: 0.99 })
      // The highlight stays behind its tab while the strip scrolls
      const distance = () =>
        strip.evaluate((node) => {
          const [pill, selected] = [":scope > span", '[aria-selected="true"]'].map((selector) =>
            node.querySelector(selector)!.getBoundingClientRect()
          ) as [DOMRect, DOMRect]
          return Math.abs(pill.left - selected.left) + Math.abs(pill.right - selected.right)
        })
      await expect.poll(distance, variant).toBeLessThan(0.5)
    }
    expect(
      await page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement
        return scrollWidth - clientWidth
      })
    ).toBeLessThanOrEqual(0)
  }

  // The selected tab is in view from the start
  await expectSelected("Option 7")
  await strips[0]!.getByRole("tab", { selected: true }).focus()
  await page.keyboard.press("End")
  await expectSelected("Option 11")
  await page.keyboard.press("Home")
  await expectSelected("Option 0")
  await strips[0]!.getByRole("tab", { name: "Option 2", exact: true }).click()
  await expectSelected("Option 2")
})

test("many tabs squeeze neither the page header nor the page", async ({ page }) => {
  await openCase(page, "page-header", { selected: "v7" })
  const title = page.getByRole("heading", { name: "Project settings" })
  const selected = page.getByRole("tab", { selected: true })
  for (const width of [800, 1000, 1280]) {
    await page.setViewportSize({ width, height: 700 })
    await expect(selected).toBeInViewport({ ratio: 0.99 })
    const { height } = (await title.boundingBox())!
    expect(height, `one line at ${width}px`).toBeLessThan(40)
    const strip = (await page.getByRole("tablist").boundingBox())!
    expect(strip.width).toBeGreaterThan(200)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    ).toBeLessThanOrEqual(0)
  }
})

test("solid buttons stay readable under the pointer", async ({ page }) => {
  for (const accent of ["#8b5cf6", "#1677c8"]) {
    for (const scheme of ["light", "dark"]) {
      await openCase(page, "gallery", { accent, scheme })
      const button = page.getByRole("button", { name: "primary", exact: true }).first()
      const color = () => button.evaluate((node) => getComputedStyle(node).backgroundColor)
      const before = await color()
      await button.hover()
      await expect.poll(color).not.toBe(before)
      expect(await findUnreadableText(page), `${accent} ${scheme}`).toEqual([])
    }
  }
})

test.describe("a tap outside", () => {
  test.use({ hasTouch: true })

  test.beforeEach(({ page }) =>
    // Chrome sends a click after every tap, iOS only when the element or one around it can be clicked.
    // Safari also leaves the focus where it is when a button is pressed.
    page.addInitScript(() => {
      const clickable = new WeakSet<EventTarget>()
      const { addEventListener } = EventTarget.prototype
      const isClickable = (target: EventTarget) =>
        target instanceof Element && (clickable.has(target) || target.matches("a, button, input"))
      EventTarget.prototype.addEventListener = function (this: EventTarget, ...args) {
        if (args[0] === "click") clickable.add(this)
        addEventListener.apply(this, args)
      }
      const stopUnlessClickable = (event: Event) => {
        if (!event.composedPath().some(isClickable)) event.stopImmediatePropagation()
      }
      addEventListener.call(window, "click", stopUnlessClickable, true)
      addEventListener.call(window, "mousedown", (event) => event.preventDefault(), true)
    })
  )

  test("closes a popup and then the dialog around it", async ({ page }) => {
    test.setTimeout(60_000)
    for (const popup of POPUPS) {
      await openCase(page, "dialog", { popup })
      await openPopup(page, popup)
      await page.touchscreen.tap(20, 700)
      await expect(popper(page), popup).toBeHidden()
      await expect(page.getByTestId("dialog"), popup).toBeVisible()
      await page.touchscreen.tap(20, 700)
      await expect(page.getByTestId("dialog"), popup).toBeHidden()
    }
  })

  test("closes a drawer and the command palette", async ({ page }) => {
    for (const name of ["drawer", "palette"]) {
      await openCase(page, name)
      const modal = page.locator("[data-ui-modal]")
      await expect(modal).toBeVisible()
      await nextTask(page)
      await page.touchscreen.tap(20, 700)
      await expect(modal, name).toBeHidden()
    }
  })

  test("closes a list on a page without a dialog", async ({ page }) => {
    await openCase(page, "selects")
    await page.getByRole("combobox", { name: "Team" }).tap()
    await expect(popper(page)).toBeVisible()
    await nextTask(page)
    await page.touchscreen.tap(700, 800)
    await expect(popper(page)).toBeHidden()
  })

  test("closes the help of a field", async ({ page }) => {
    await openCase(page, "help")
    await page.getByRole("button", { name: "Only for invoices" }).tap()
    await expect(page.getByRole("tooltip")).toHaveCount(1)
    await nextTask(page)
    await page.touchscreen.tap(400, 500)
    await expect(page.getByRole("tooltip")).toHaveCount(0)
  })
})

test.describe("help of a field", () => {
  test.use({ hasTouch: true })

  test("opens with a tap and closes with the next one", async ({ page }) => {
    await openCase(page, "help")
    const button = page.getByRole("button", { name: "Only for invoices" })
    const help = page.getByRole("tooltip")
    await button.tap()
    await expect(help).toHaveCount(1)
    await button.tap()
    await expect(help).toHaveCount(0)
    await button.tap()
    await expect(help).toHaveCount(1)
    await page.touchscreen.tap(400, 500)
    await expect(help).toHaveCount(0)
  })
})

test.describe("resize handle", () => {
  test.use({ hasTouch: true })

  test("moves with the mouse, a finger and the keyboard", async ({ page }) => {
    await openCase(page, "resize")
    const handle = page.getByRole("separator", { name: "Resize" })
    const panelWidth = () =>
      page.getByTestId("panel").evaluate((node) => Math.round(node.getBoundingClientRect().width))
    const handleCenter = async () => {
      const box = (await handle.boundingBox())!
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    expect(await panelWidth()).toBe(200)

    let { x, y } = await handleCenter()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 60, y + 300, { steps: 4 })
    expect(await panelWidth()).toBe(260)
    await page.mouse.up()
    await page.mouse.move(x, y)
    expect(await panelWidth()).toBe(260)

    const client = await page.context().newCDPSession(page)
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", left?: number) =>
      client.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: left === undefined ? [] : [{ x: left, y }]
      })
    ;({ x, y } = await handleCenter())
    await touch("touchStart", x)
    await touch("touchMove", x - 40)
    await touch("touchMove", x - 80)
    await expect.poll(panelWidth).toBe(180)
    await touch("touchEnd")

    await handle.focus()
    const position = Number(await handle.getAttribute("aria-valuenow"))
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Shift+ArrowRight")
    await expect.poll(panelWidth).toBe(240)
    await expect
      .poll(async () => Number(await handle.getAttribute("aria-valuenow")))
      .toBeGreaterThan(position)
    await expect(events(page)).toHaveText("end,end,end,end")
  })
})

test.describe("accessibility", () => {
  const rules: axe.RunOptions["rules"] = {
    // Page-level rules do not apply to a fixture with a single component
    region: { enabled: false },
    "page-has-heading-one": { enabled: false },
    "heading-order": { enabled: false },
    // Reka UI hides the page behind a modal menu but leaves its controls focusable
    "aria-hidden-focus": { enabled: false }
  }

  for (const scheme of ["light", "dark"]) {
    test(`overlays and cards pass axe in the ${scheme} theme`, async ({ page }) => {
      for (const name of ["dialog", "confirm", "drawer", "palette", "toasts", "cards"]) {
        await openCase(page, name, { scheme })
        if (name !== "cards") await expect(page.getByRole("dialog").first()).toBeVisible()
        expect(await findViolations(page, { rules }), name).toEqual([])
      }
    })

    test(`open popups pass axe in the ${scheme} theme`, async ({ page }) => {
      test.setTimeout(60_000)
      for (const popup of POPUPS) {
        await openCase(page, "dialog", { popup, scheme })
        await openPopup(page, popup)
        expect(await findViolations(page, { rules }), popup).toEqual([])
      }
    })

    test(`text is readable in every preset in the ${scheme} theme`, async ({ page }) => {
      test.setTimeout(60_000)
      for (const preset of PRESETS) {
        await openCase(page, "gallery", { preset, scheme })
        expect(await findUnreadableText(page), preset).toEqual([])
      }
    })

    test(`highlighted code is readable in every preset in the ${scheme} theme`, async ({
      page
    }) => {
      await openCase(page, "addon-code", { scheme })
      // The colors of the code come later than the code
      await expect(page.locator(".shiki").first()).toBeVisible({ timeout: 20_000 })
      await expect(page.locator("pre:not(.shiki)")).toHaveCount(0)
      expect(await findUnreadableText(page)).toEqual([])
    })

    test(`text is readable on both ends of a gradient card in the ${scheme} theme`, async ({
      page
    }) => {
      // The preset colors and accents whose text is dark or close to the limit
      for (const accent of ["", "#8b5cf6", "#ea580c", "#16a34a", "#ec4899", "#1677c8"]) {
        await openCase(page, "gradients", { scheme, ...(accent && { accent }) })
        const contrasts = await page.locator("[data-ui-gradient]").evaluateAll((cards) => {
          const context = document.createElement("canvas").getContext("2d")!
          const luminance = (color: string) => {
            context.fillStyle = color
            context.fillRect(0, 0, 1, 1)
            const [r, g, b] = Array.from(context.getImageData(0, 0, 1, 1).data, (channel) => {
              const value = channel / 255
              return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
            }) as [number, number, number]
            return 0.2126 * r + 0.7152 * g + 0.0722 * b
          }
          return cards.map((card) => {
            const { backgroundImage, color } = getComputedStyle(card)
            const text = luminance(color)
            return (backgroundImage.match(/(?:rgb|color)\([^()]+\)/g) ?? []).map((end) => {
              const background = luminance(end)
              const [light, dark] = [Math.max(text, background), Math.min(text, background)]
              return (light + 0.05) / (dark + 0.05)
            })
          })
        })
        expect(contrasts, accent).toHaveLength(7)
        for (const ends of contrasts) {
          expect(ends, accent).toHaveLength(2)
          expect(Math.min(...ends), accent).toBeGreaterThanOrEqual(4.5)
        }
      }
    })

    test(`every component is readable in the ${scheme} theme`, async ({ page }) => {
      test.setTimeout(60_000)
      test.slow()
      // The scheduler draws the current time across its events, the test would depend on the hour
      await page.clock.setFixedTime(new Date("2026-06-15T12:00:00"))
      await openCase(page, "catalog", { scheme })
      await expect(page.locator("section[data-component]")).not.toHaveCount(0, { timeout: 60_000 })
      const plainCode = page.locator('[data-component="TactCodeBlock"] pre:not(.shiki)')
      await expect(plainCode).toHaveCount(0, { timeout: 30_000 })
      expect(await findUnreadableText(page)).toEqual([])
    })
  }
})

test("TactActionSheet closes by dragging down and by clicking backdrop", async ({ page }) => {
  await page.goto("/#/component/TactActionSheet", { waitUntil: "networkidle" })
  const openBtn = page.getByRole("button", { name: "Open preview" })
  await openBtn.click()
  const panel = page.locator("[data-ui-modal]")
  await expect(panel).toBeVisible()
  await finishAnimations(page)

  const header = panel.locator(":scope > div").first()
  const box = await header.boundingBox()
  expect(box).not.toBeNull()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + 10)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + 180, { steps: 6 })
  await page.mouse.up()
  await expect(panel).toBeHidden()

  await openBtn.click()
  await expect(panel).toBeVisible()
  await finishAnimations(page)
  await page.mouse.click(10, 10)
  await expect(panel).toBeHidden()
})
