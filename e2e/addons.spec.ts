import { expect, type Locator, type Page, test } from "@playwright/test"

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
