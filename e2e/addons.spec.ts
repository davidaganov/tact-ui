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

  const touchCard = async (page: Page) => {
    await open(page, "addon-kanban")
    const card = page.locator('[data-kanban-card="Two"]')
    const { x, y, width, height } = await boxOf(card)
    const session = await page.context().newCDPSession(page)
    const send = (type: string, touchPoints: { x: number; y: number }[]) =>
      session.send("Input.dispatchTouchEvent", { type: type as "touchStart", touchPoints })
    const point = (offset: number) => [{ x: x + width / 2, y: y + height / 2 + offset }]
    await send("touchStart", point(0))
    return {
      moveTo: async (distance: number) => {
        for (let i = 1; i <= 10; i++) await send("touchMove", point((distance * i) / 10))
      },
      end: () => send("touchEnd", [])
    }
  }
  const scrolled = (page: Page) => page.evaluate(() => window.scrollY)

  test("a swipe over a card scrolls the page", async ({ page }) => {
    const finger = await touchCard(page)
    await finger.moveTo(-200)
    await finger.end()
    await expect.poll(() => scrolled(page)).toBeGreaterThan(50)
    await expect(page.getByTestId("order")).toHaveText(ORDER)
  })

  test("a card is picked up after a hold", async ({ page }) => {
    const finger = await touchCard(page)
    await expect(page.locator("div.fixed", { hasText: "Two" })).toBeVisible()
    await finger.moveTo(150)
    await finger.end()
    await expect(page.getByTestId("order")).toHaveText("One Three Four Two | Five")
    expect(await scrolled(page)).toBe(0)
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
